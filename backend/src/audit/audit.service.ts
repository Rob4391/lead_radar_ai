import { Injectable, Logger } from '@nestjs/common';
import { classifyPerformanceScore, extractInternalLinks, hasViewportMetaTag, isSlowLoad, isWebsiteOld } from './checks';
import { extractHomepageContacts } from './homepage-contacts';
import { assertPublicUrl, safeFetch, UnsafeUrlError } from './safe-fetch';

type BrokenLink = {
    sourceUrl: string;
    url: string;
    status: number | null;
};

export interface AuditResult {
    websiteAgeYears: number | null;
    isOldWebsite: boolean;
    mobileFriendly: boolean;
    isSlowLoad: boolean;
    hasBrokenPages: boolean;
    brokenLinks: BrokenLink[];
}

const PAGESPEED_URL = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

@Injectable()
export class AuditService {
    private readonly logger = new Logger(AuditService.name);

    private async getWebsiteAge(website: string): Promise<{ ageYears: number | null; isOld: boolean }> {
        try {
            // Stripping the scheme matters: Wayback often only has old http:// snapshots
            // and won't match an https:// query against them. timestamp=19960101 biases
            // the "closest" match toward the earliest snapshot on record, since the API
            // otherwise defaults to the snapshot closest to now.
            const bareUrl = website.replace(/^https?:\/\//i, '');
            const res = await fetch(`https://archive.org/wayback/available?url=${encodeURIComponent(bareUrl)}&timestamp=19960101`);
            if (!res.ok) return { ageYears: null, isOld: false };
            const data: any = await res.json();
            const timestamp = data?.archived_snapshots?.closest?.timestamp ?? null;
            return isWebsiteOld(timestamp);
        } catch (err) {
            this.logger.warn(`Wayback lookup failed for ${website}: ${(err as Error).message}`);
            return { ageYears: null, isOld: false };
        }
    }

    private async getHomepage(website: string): Promise<{ url: string; html: string } | null> {
        try {
            const res = await safeFetch(website);
            if (!res.ok) return null;
            return { url: res.url || website, html: await res.text() };
        } catch (err) {
            if (err instanceof UnsafeUrlError) throw err;
            this.logger.warn(`Homepage fetch failed for ${website}: ${(err as Error).message}`);
            return null;
        }
    }

    private async findBrokenInternalLinks(sourceUrl: string, html: string): Promise<BrokenLink[]> {
        const links = extractInternalLinks(html, sourceUrl);
        const failures = await Promise.all(links.map(async (url): Promise<BrokenLink | null> => {
            try {
                const res = await safeFetch(url, { method: 'HEAD' });
                return res.status >= 400 ? { sourceUrl, url, status: res.status } : null;
            } catch (err) {
                if (err instanceof UnsafeUrlError) return null;
                return { sourceUrl, url, status: null };
            }
        }));
        return failures.filter((link): link is BrokenLink => link !== null);
    }

    private async getPerformance(website: string): Promise<{ isSlow: boolean }> {
        const apiKey = process.env.PAGESPEED_API_KEY;
        if (!apiKey) return { isSlow: false };
        try {
            const url = `${PAGESPEED_URL}?url=${encodeURIComponent(website)}&key=${apiKey}&strategy=mobile`;
            const res = await fetch(url);
            if (!res.ok) return { isSlow: false };
            const data: any = await res.json();
            const score = data?.lighthouseResult?.categories?.performance?.score ?? null;
            const slowBySCore = classifyPerformanceScore(score);

            const loadTimeMs = data?.lighthouseResult?.audits?.['speed-index']?.numericValue ?? null;
            const slowByTime = typeof loadTimeMs === 'number' ? isSlowLoad(loadTimeMs) : null;

            return { isSlow: Boolean(slowBySCore ?? slowByTime ?? false) };
        } catch (err) {
            this.logger.warn(`PageSpeed lookup failed for ${website}: ${(err as Error).message}`);
            return { isSlow: false };
        }
    }

    async auditWebsite(website: string): Promise<AuditResult & { contacts?: ReturnType<typeof extractHomepageContacts> }> {
        // Fail loudly (UnsafeUrlError) instead of saving "not mobile-friendly"
        // for a site we refused to fetch.
        await assertPublicUrl(website);
        const [ageResult, homepage, perf] = await Promise.all([
            this.getWebsiteAge(website),
            this.getHomepage(website),
            this.getPerformance(website),
        ]);

        const mobileFriendly = homepage ? hasViewportMetaTag(homepage.html) : false;
        const brokenLinks = homepage ? await this.findBrokenInternalLinks(homepage.url, homepage.html) : [];

        return {
            websiteAgeYears: ageResult.ageYears,
            isOldWebsite: ageResult.isOld,
            mobileFriendly,
            isSlowLoad: perf.isSlow,
            hasBrokenPages: brokenLinks.length > 0,
            brokenLinks,
            contacts: homepage ? extractHomepageContacts(homepage.html, homepage.url) : undefined,
        };
    }
}
