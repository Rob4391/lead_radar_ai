import { Injectable, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { computeOpportunityScore } from './scoring';
import { rankCompetitors } from './competitors';
import { LeadStatus } from './lead-status';
import { mergeActivities } from './lead-activity';
import type { PlaceResult } from './places/places.service';
import type { AuditService } from './audit/audit.service';
import type { EditLeadDraftDto } from './leads.dto';

@Injectable()
export class LeadsService implements OnModuleInit {
    private prisma = new PrismaClient();

    async onModuleInit() {
        await this.prisma.$connect();
    }

    async findAll(filter?: { city?: string; category?: string }) {
        const originalLocation: Prisma.LeadWhereInput = {};
        if (filter?.city) originalLocation.city = { equals: filter.city, mode: 'insensitive' };
        if (filter?.category) originalLocation.category = { equals: filter.category, mode: 'insensitive' };
        const where: Prisma.LeadWhereInput = filter?.city || filter?.category ? {
            OR: [
                originalLocation,
                { searchMatches: { some: { city: filter.city?.toLowerCase() || undefined, category: filter.category?.toLowerCase() || undefined } } },
            ],
        } : {};
        return this.prisma.lead.findMany({ where, orderBy: [{ score: 'desc' }, { createdAt: 'desc' }] });
    }

    async create(lead: any) {
        return this.prisma.lead.create({ data: lead });
    }

    async upsertFromPlace(place: PlaceResult, city: string, category: string) {
        const score = computeOpportunityScore(place);
        const rating = place.rating ?? null;
        return this.prisma.$transaction(async db => {
            const lead = await db.lead.upsert({
                where: { placeId: place.placeId },
                update: { name: place.name, phone: place.phone, website: place.website, reviewCount: place.reviewCount, rating, score },
                create: {
                    placeId: place.placeId,
                    name: place.name,
                    phone: place.phone,
                    website: place.website,
                    reviewCount: place.reviewCount,
                    rating,
                    score,
                    city,
                    category,
                    emails: [],
                    urls: [],
                    titles: [],
                },
            });
            // A place can match multiple city/category searches. Keep every match
            // without duplicating the lead, its audit, or a user's activity.
            await db.leadSearchMatch.createMany({
                data: [{ leadId: lead.id, city: city.toLowerCase(), category: category.toLowerCase() }],
                skipDuplicates: true,
            });
            return lead;
        });
    }

    // Recompute + persist scores for existing leads (e.g. after schema/algorithm changes).
    async scoreLeads(filter?: { city?: string; category?: string }) {
        const leads = await this.findAll(filter);
        const updated = [];
        for (const lead of leads) {
            const score = computeOpportunityScore(lead);
            updated.push(await this.prisma.lead.update({ where: { id: lead.id }, data: { score } }));
        }
        return updated;
    }

    async findById(id: number) {
        return this.prisma.lead.findUnique({ where: { id } });
    }

    async saveAudit(lead: { id: number; website: string | null; emails: string[] }, result: Awaited<ReturnType<AuditService['auditWebsite']>>) {
        const { contacts, ...audit } = result;
        const { emails = [], instagram, facebook } = contacts ?? {};
        const mergedEmails = new Map(lead.emails.map(email => [email.toLowerCase(), email]));
        for (const email of emails) {
            if (!mergedEmails.has(email.toLowerCase())) mergedEmails.set(email.toLowerCase(), email);
        }
        return this.prisma.lead.update({
            where: { id: lead.id, website: lead.website },
            data: {
                ...audit,
                ...(emails.length ? { emails: [...mergedEmails.values()] } : {}),
                ...(instagram ? { instagram } : {}),
                ...(facebook ? { facebook } : {}),
                auditedAt: new Date(),
            },
        });
    }

    async findActivity(userId: string, leadId: number) {
        return this.prisma.leadActivity.findUnique({ where: { userId_leadId: { userId, leadId } } });
    }

    // Shared leads + this user's private activity, in the flat shape the
    // frontend reads. Without a user (admin key) leads come back with defaults.
    async withActivity<L extends { id: number }>(leads: L[], userId?: string) {
        if (!userId || leads.length === 0) return mergeActivities(leads, []);
        const activities = await this.prisma.leadActivity.findMany({
            where: { userId, leadId: { in: leads.map((l) => l.id) } },
        });
        return mergeActivities(leads, activities);
    }

    private upsertActivity(userId: string, leadId: number, data: Record<string, unknown>) {
        return this.prisma.leadActivity.upsert({
            where: { userId_leadId: { userId, leadId } },
            update: data,
            create: { userId, leadId, ...data },
        });
    }

    async saveOutreach(userId: string, leadId: number, messages: { coldEmail: string; linkedinMessage: string; whatsappMessage: string }) {
        return this.upsertActivity(userId, leadId, { ...messages, outreachGeneratedAt: new Date() });
    }

    async saveProposal(userId: string, leadId: number, proposal: string) {
        return this.upsertActivity(userId, leadId, { proposal, proposalGeneratedAt: new Date() });
    }

    async editDraft(userId: string, leadId: number, field: EditLeadDraftDto['field'], text: string) {
        const { count } = await this.prisma.leadActivity.updateMany({
            where: { userId, leadId, [field]: { not: null } },
            data: { [field]: text },
        });
        return count > 0;
    }

    async updateStatus(userId: string, leadId: number, status: LeadStatus, notes?: string) {
        return this.upsertActivity(userId, leadId, {
            status,
            ...(notes !== undefined ? { notes } : {}),
            statusUpdatedAt: new Date(),
        });
    }

    async findCompetitors(id: number, limit = 3) {
        const lead = await this.findById(id);
        if (!lead) return null;

        const candidates = await this.prisma.lead.findMany({
            where: { city: lead.city, category: lead.category },
        });
        return rankCompetitors(candidates, id, limit);
    }
}
