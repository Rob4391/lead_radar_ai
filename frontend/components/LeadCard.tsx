import React, { useState } from 'react';
import { parseInstagramLink } from '../lib/instagram-profile';
import { ReactionEmote, type Reaction } from './ReactionEmote';

interface OutreachMessages {
    coldEmail: string;
    linkedinMessage: string;
    whatsappMessage: string;
}

interface BrokenLink {
    sourceUrl: string;
    url: string;
    status: number | null;
}

interface LeadContacts {
    emails?: string[];
    instagram?: string | null;
    facebook?: string | null;
}

export interface AuditResult extends LeadContacts {
    websiteAgeYears: number | null;
    isOldWebsite: boolean;
    mobileFriendly: boolean;
    isSlowLoad: boolean;
    hasBrokenPages: boolean;
    brokenLinks?: BrokenLink[] | null;
}

interface Competitor {
    id: number;
    name?: string | null;
    website?: string | null;
    reviewCount?: number | null;
    instagram?: string | null;
    facebook?: string | null;
}

interface Lead extends LeadContacts {
    id: number;
    name?: string;
    phone?: string;
    city?: string;
    category?: string;
    website?: string;
    score?: number;
    rating?: number | null;
    reviewCount?: number | null;
    coldEmail?: string;
    linkedinMessage?: string;
    whatsappMessage?: string;
    websiteAgeYears?: number | null;
    isOldWebsite?: boolean;
    mobileFriendly?: boolean;
    isSlowLoad?: boolean;
    hasBrokenPages?: boolean;
    brokenLinks?: BrokenLink[] | null;
    auditedAt?: string | null;
    proposal?: string | null;
    proposalGeneratedAt?: string | null;
    status?: LeadStatus;
    notes?: string | null;
}

type LeadStatus = 'NEW' | 'CONTACTED' | 'REPLIED' | 'WON' | 'LOST';

const STATUS_STYLES: Record<LeadStatus, string> = {
    NEW: 'bg-slate-100 text-slate-600',
    CONTACTED: 'bg-blue-100 text-blue-700',
    REPLIED: 'bg-amber-100 text-amber-700',
    WON: 'bg-emerald-100 text-emerald-700',
    LOST: 'bg-red-100 text-red-700',
};

const TABS: { key: keyof OutreachMessages; label: string }[] = [
    { key: 'coldEmail', label: 'Email' },
    { key: 'linkedinMessage', label: 'LinkedIn' },
    { key: 'whatsappMessage', label: 'WhatsApp' },
];

function DraftEditor({ label, initialText, onSave, onCancel }: {
    label: string;
    initialText: string;
    onSave: (text: string) => Promise<void>;
    onCancel: () => void;
}) {
    const [text, setText] = useState(initialText);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    return (
        <form className="mt-2" onSubmit={async event => {
            event.preventDefault();
            if (saving || !text.trim()) return;
            setSaving(true);
            setError('');
            try {
                await onSave(text);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to save draft.');
                setSaving(false);
            }
        }}>
            <textarea aria-label={label} rows={8} maxLength={20000} disabled={saving} value={text}
                onChange={event => setText(event.target.value)}
                className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-700" />
            {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
            <div className="mt-2 flex gap-3 text-xs font-medium">
                <button type="submit" className="text-brand-700 disabled:opacity-50" disabled={saving || !text.trim()}>
                    {saving ? 'Saving…' : 'Save'}
                </button>
                <button type="button" className="text-slate-500" disabled={saving} onClick={onCancel}>Cancel</button>
            </div>
        </form>
    );
}

// Each lead action lives in its own collapsed-by-default section so a card
// with all five features generated doesn't turn into a wall of text - the
// summary row alone tells you what's available before you open anything.
function Section({ title, reaction, leadId, defaultOpen, children }: {
    title: string;
    reaction: Reaction;
    leadId: number;
    defaultOpen?: boolean;
    children: React.ReactNode;
}) {
    return (
        <details className="group mt-3 border-t border-slate-100 pt-3" open={defaultOpen}>
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-slate-700 marker:content-none">
                <span className="inline-flex items-center gap-2"><ReactionEmote reaction={reaction} size={18} group={leadId} />{title}</span>
                <span className="text-slate-400 transition-transform group-open:rotate-180">⌄</span>
            </summary>
            <div className="mt-2">{children}</div>
        </details>
    );
}

function emailLink(email: string): string | undefined {
    const parts = /^([^@]+)@([^@]+)$/.exec(email);
    if (!parts) return undefined;
    const [, localPart, domain] = parts;
    return `mailto:${encodeURIComponent(localPart)}@${encodeURIComponent(domain)}`;
}

export default function LeadCard({ lead, onAudit, hidden }: {
    lead: Lead;
    onAudit?: (audit: AuditResult & { auditedAt: string }) => void;
    hidden?: boolean;
}) {
    const initial: OutreachMessages | null =
        lead.coldEmail && lead.linkedinMessage && lead.whatsappMessage
            ? { coldEmail: lead.coldEmail, linkedinMessage: lead.linkedinMessage, whatsappMessage: lead.whatsappMessage }
            : null;

    const [messages, setMessages] = useState<OutreachMessages | null>(initial);
    const [activeTab, setActiveTab] = useState<keyof OutreachMessages>('coldEmail');
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [language, setLanguage] = useState('english');
    const [editingOutreach, setEditingOutreach] = useState(false);
    const [editingProposal, setEditingProposal] = useState(false);

    const saveDraft = async (field: keyof OutreachMessages | 'proposal', text: string) => {
        const res = await fetch(`/api/proxy/leads/${lead.id}/draft`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ field, text }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || data.error || 'Failed to save draft.');
        return data.text as string;
    };

    const [status, setStatus] = useState<LeadStatus>(lead.status ?? 'NEW');
    const [notes, setNotes] = useState(lead.notes ?? '');
    const [isSavingStatus, setIsSavingStatus] = useState(false);
    const [statusError, setStatusError] = useState('');

    const saveStatus = async (newStatus: LeadStatus, newNotes: string) => {
        setIsSavingStatus(true);
        setStatusError('');
        try {
            const res = await fetch(`/api/proxy/leads/${lead.id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus, notes: newNotes }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to update status.');
            setStatus(newStatus);
        } catch (err: any) {
            setStatusError(err.message || 'Failed to update status.');
        } finally {
            setIsSavingStatus(false);
        }
    };

    const [lists, setLists] = useState<{ id: number; name: string }[] | null>(null);
    const [selectedListId, setSelectedListId] = useState('');
    const [isAddingToList, setIsAddingToList] = useState(false);
    const [listMessage, setListMessage] = useState('');

    const loadLists = async () => {
        try {
            const res = await fetch('/api/proxy/lists');
            const data = await res.json();
            if (res.ok) setLists(data);
        } catch {
            // silently ignore; the "Add to list" control just won't populate
        }
    };

    const addToList = async () => {
        if (!selectedListId) return;
        setIsAddingToList(true);
        setListMessage('');
        try {
            const res = await fetch(`/api/proxy/lists/${selectedListId}/leads`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ leadId: lead.id }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to add to list.');
            setListMessage('Added!');
            setTimeout(() => setListMessage(''), 1500);
        } catch (err: any) {
            setListMessage(err.message || 'Failed to add to list.');
        } finally {
            setIsAddingToList(false);
        }
    };

    const initialAudit: AuditResult | null = lead.auditedAt
        ? {
            websiteAgeYears: lead.websiteAgeYears ?? null,
            isOldWebsite: Boolean(lead.isOldWebsite),
            mobileFriendly: Boolean(lead.mobileFriendly),
            isSlowLoad: Boolean(lead.isSlowLoad),
            hasBrokenPages: Boolean(lead.hasBrokenPages),
            brokenLinks: lead.brokenLinks,
        }
        : null;
    const [audit, setAudit] = useState<AuditResult | null>(initialAudit);
    const [isAuditing, setIsAuditing] = useState(false);
    const [auditError, setAuditError] = useState('');
    const emails = audit?.emails ?? lead.emails ?? [];
    const websiteInstagram = parseInstagramLink(lead.website);
    const instagram = websiteInstagram?.profileUrl
        ?? parseInstagramLink(audit?.instagram)?.profileUrl
        ?? parseInstagramLink(lead.instagram)?.profileUrl;
    const facebook = audit?.facebook ?? lead.facebook;

    const runAudit = async (force = false) => {
        setIsAuditing(true);
        setAuditError('');
        try {
            const res = await fetch(`/api/proxy/leads/${lead.id}/audit${force ? '?force=true' : ''}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to audit website.');
            setAudit(data);
            onAudit?.(data);
        } catch (err: any) {
            setAuditError(err.message || 'Failed to audit website.');
        } finally {
            setIsAuditing(false);
        }
    };

    const [proposal, setProposal] = useState<string | null>(lead.proposal ?? null);
    const [isGeneratingProposal, setIsGeneratingProposal] = useState(false);
    const [proposalError, setProposalError] = useState('');
    const [proposalCopied, setProposalCopied] = useState(false);

    const generateProposal = async (force = false) => {
        if (force && !window.confirm('Replace the saved proposal with a new draft?')) return;
        setIsGeneratingProposal(true);
        setProposalError('');
        try {
            const res = await fetch(`/api/proxy/leads/${lead.id}/proposal${force ? '?force=true' : ''}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to generate proposal.');
            setProposal(data.proposal);
        } catch (err: any) {
            setProposalError(err.message || 'Failed to generate proposal.');
        } finally {
            setIsGeneratingProposal(false);
        }
    };

    const copyProposal = async () => {
        if (!proposal) return;
        try {
            await navigator.clipboard.writeText(proposal);
            setProposalCopied(true);
            setTimeout(() => setProposalCopied(false), 1500);
        } catch {
            // clipboard API unavailable; silently ignore
        }
    };

    const normalizeIndianPhone = (raw: string): string => {
        const digits = raw.replace(/[^0-9]/g, '');
        if (digits.startsWith('91') && digits.length === 12) return digits;
        const local = digits.replace(/^0+/, '');
        return `91${local}`;
    };

    const [competitors, setCompetitors] = useState<Competitor[] | null>(null);
    const [isLoadingCompetitors, setIsLoadingCompetitors] = useState(false);
    const [competitorsError, setCompetitorsError] = useState('');

    const loadCompetitors = async () => {
        setIsLoadingCompetitors(true);
        setCompetitorsError('');
        try {
            const res = await fetch(`/api/proxy/leads/${lead.id}/competitors`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to load competitors.');
            setCompetitors(data);
        } catch (err: any) {
            setCompetitorsError(err.message || 'Failed to load competitors.');
        } finally {
            setIsLoadingCompetitors(false);
        }
    };

    const whatsappLink = lead.phone
        ? `https://wa.me/${normalizeIndianPhone(lead.phone)}${messages ? `?text=${encodeURIComponent(messages.whatsappMessage)}` : ''}`
        : null;

    const generate = async (force = false) => {
        if (force && !window.confirm('Replace the saved email, LinkedIn, and WhatsApp drafts?')) return;
        setIsGenerating(true);
        setError('');
        try {
            const params = new URLSearchParams();
            if (force) params.set('force', 'true');
            if (language !== 'english') params.set('language', language);
            const query = params.toString();
            const res = await fetch(`/api/proxy/leads/${lead.id}/outreach${query ? `?${query}` : ''}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to generate outreach messages.');
            setMessages({ coldEmail: data.coldEmail, linkedinMessage: data.linkedinMessage, whatsappMessage: data.whatsappMessage });
        } catch (err: any) {
            setError(err.message || 'Failed to generate outreach messages.');
        } finally {
            setIsGenerating(false);
        }
    };

    const copyActive = async () => {
        if (!messages) return;
        try {
            await navigator.clipboard.writeText(messages[activeTab]);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // clipboard API unavailable; silently ignore
        }
    };

    return (
        <div hidden={hidden} className="rounded-xl border border-slate-100 bg-gradient-to-b from-surface to-brand-50/40 p-4 shadow-sm transition hover:shadow-md">
            <div className="flex items-start justify-between gap-2">
                <strong className="text-slate-900">{lead.name}</strong>
                <div className="flex items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}>{status}</span>
                    <span className="badge">{lead.city}</span>
                </div>
            </div>
            <div className="mt-1 text-sm text-slate-500">{lead.category}</div>
            {lead.rating != null && (
                <div className="mt-1 text-sm text-slate-600">
                    Google rating {lead.rating.toFixed(1)}/5
                    {lead.reviewCount != null && ` (${lead.reviewCount} ${lead.reviewCount === 1 ? 'review' : 'reviews'})`}
                </div>
            )}
            {typeof lead.score === 'number' && (
                <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs uppercase tracking-wide text-slate-400">Opportunity</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${lead.score >= 70 ? 'bg-emerald-100 text-emerald-700' : lead.score >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                        {Math.round(lead.score)}
                    </span>
                </div>
            )}
            {lead.website && !websiteInstagram && (
                <a className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline" href={lead.website} target="_blank" rel="noreferrer">
                    {lead.website}
                </a>
            )}
            {(emails.length > 0 || instagram || facebook) && (
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-brand-700">
                    {emails.map(email => (
                        <a className="break-all hover:underline" key={email} href={emailLink(email)}>
                            {email}
                        </a>
                    ))}
                    {instagram && (
                        <a className="hover:underline" href={instagram} target="_blank" rel="noreferrer">Instagram</a>
                    )}
                    {facebook?.startsWith('https://www.facebook.com/') && (
                        <a className="hover:underline" href={facebook} target="_blank" rel="noreferrer">Facebook</a>
                    )}
                </div>
            )}

            <Section title="Outreach" reaction="outreach" leadId={lead.id} defaultOpen>
                <select
                    className="mb-2 w-full rounded-lg border border-slate-200 bg-surface px-2 py-1 text-xs text-slate-600"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    disabled={isGenerating}
                >
                    <option value="english">English</option>
                    <option value="hindi">Hindi</option>
                    <option value="gujarati">Gujarati</option>
                    <option value="tamil">Tamil</option>
                    <option value="marathi">Marathi</option>
                </select>
                {!messages && (
                    <button
                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand-200 bg-surface px-3 py-1.5 text-sm font-medium text-brand-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isGenerating}
                        onClick={() => generate(false)}
                    >
                        <ReactionEmote reaction="write" size={18} group={lead.id} animate={isGenerating} />
                        {isGenerating ? 'Writing outreach…' : 'Generate outreach'}
                    </button>
                )}

                {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

                {messages && (
                    <div>
                        <div className="flex gap-1">
                            {TABS.map(tab => (
                                <button
                                    key={tab.key}
                                    disabled={editingOutreach}
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`rounded-md px-2 py-1 text-xs font-medium transition ${activeTab === tab.key ? 'bg-action text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                        {editingOutreach ? (
                            <DraftEditor label="Edit outreach draft" initialText={messages[activeTab]}
                                onCancel={() => setEditingOutreach(false)}
                                onSave={async text => {
                                    const saved = await saveDraft(activeTab, text);
                                    setMessages(current => current && { ...current, [activeTab]: saved });
                                    setEditingOutreach(false);
                                }} />
                        ) : (
                            <>
                                <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                                    {messages[activeTab]}
                                </p>
                                <div className="mt-2 flex items-center justify-between">
                                    <button className="text-xs font-medium text-brand-700 hover:underline" onClick={copyActive}>
                                        {copied ? 'Copied!' : 'Copy'}
                                    </button>
                                    <button className="text-xs font-medium text-brand-700 hover:underline" disabled={isGenerating} onClick={() => setEditingOutreach(true)}>Edit</button>
                                    <button className="text-xs font-medium text-slate-400 hover:text-slate-600" disabled={isGenerating} onClick={() => generate(true)}>
                                        {isGenerating ? 'Regenerating…' : 'Regenerate'}
                                    </button>
                                </div>
                                {whatsappLink && (
                                    <a
                                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3 py-1.5 text-center text-sm font-medium text-white transition hover:bg-emerald-600"
                                        href={whatsappLink}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <ReactionEmote reaction="message" size={18} group={lead.id} />
                                        Send on WhatsApp
                                    </a>
                                )}
                            </>
                        )}
                    </div>
                )}
            </Section>

            {lead.website && (
                <Section title="Website audit" reaction="audit" leadId={lead.id}>
                    {!audit && (
                        <button
                            className="w-full rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={isAuditing}
                            onClick={() => runAudit(false)}
                        >
                            {isAuditing ? 'Auditing website…' : 'Run audit'}
                        </button>
                    )}
                    {auditError && <p className="mt-2 text-xs text-red-600">{auditError}</p>}
                    {audit && (
                        <div>
                            <div className="flex flex-wrap gap-1.5 text-xs">
                                {audit.isOldWebsite && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-700">
                                        Website is {audit.websiteAgeYears ?? '5+'} yrs old
                                    </span>
                                )}
                                {!audit.mobileFriendly && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-700">Not mobile-friendly</span>
                                )}
                                {audit.isSlowLoad && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-700">Slow load</span>
                                )}
                                {audit.hasBrokenPages && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-700">Broken links</span>
                                )}
                                {!audit.isOldWebsite && audit.mobileFriendly && !audit.isSlowLoad && !audit.hasBrokenPages && (
                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700">No issues found</span>
                                )}
                            </div>
                            {audit.brokenLinks?.length ? (
                                <ul aria-label="Broken link details" className="mt-2 space-y-2 text-xs text-slate-600">
                                    {audit.brokenLinks.map(link => (
                                        <li key={link.url} className="break-all rounded-md bg-slate-50 p-2">
                                            <p className="font-medium text-slate-700">{link.url}</p>
                                            <p>{link.status == null ? 'No HTTP response' : `HTTP ${link.status}`}</p>
                                            <p>Found on {link.sourceUrl}</p>
                                        </li>
                                    ))}
                                </ul>
                            ) : audit.hasBrokenPages && (
                                <p className="mt-2 text-xs text-slate-600">Re-audit to see which links failed.</p>
                            )}
                            <button className="mt-2 text-xs font-medium text-slate-400 hover:text-slate-600" disabled={isAuditing} onClick={() => runAudit(true)}>
                                {isAuditing ? 'Re-auditing…' : 'Re-audit'}
                            </button>
                        </div>
                    )}
                </Section>
            )}

            <Section title="Proposal" reaction="proposal" leadId={lead.id}>
                {!proposal && (
                    <button
                        className="w-full rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isGeneratingProposal}
                        onClick={() => generateProposal(false)}
                    >
                        {isGeneratingProposal ? 'Writing proposal…' : 'Generate proposal'}
                    </button>
                )}
                {proposalError && <p className="mt-2 text-xs text-red-600">{proposalError}</p>}
                {proposal && (editingProposal ? (
                    <DraftEditor label="Edit proposal" initialText={proposal}
                        onCancel={() => setEditingProposal(false)}
                        onSave={async text => {
                            setProposal(await saveDraft('proposal', text));
                            setEditingProposal(false);
                        }} />
                ) : (
                    <div>
                        <p className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                            {proposal}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                            <button className="text-xs font-medium text-brand-700 hover:underline" onClick={copyProposal}>
                                {proposalCopied ? 'Copied!' : 'Copy'}
                            </button>
                            <button className="text-xs font-medium text-brand-700 hover:underline" disabled={isGeneratingProposal} onClick={() => setEditingProposal(true)}>Edit</button>
                            <button className="text-xs font-medium text-slate-400 hover:text-slate-600" disabled={isGeneratingProposal} onClick={() => generateProposal(true)}>
                                {isGeneratingProposal ? 'Regenerating…' : 'Regenerate'}
                            </button>
                        </div>
                    </div>
                ))}
            </Section>

            <Section title="Competitors" reaction="competition" leadId={lead.id}>
                {competitors === null && (
                    <button
                        className="w-full rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={isLoadingCompetitors}
                        onClick={loadCompetitors}
                    >
                        {isLoadingCompetitors ? 'Finding competitors…' : 'Compare to competitors'}
                    </button>
                )}
                {competitorsError && <p className="mt-2 text-xs text-red-600">{competitorsError}</p>}
                {competitors && competitors.length === 0 && (
                    <p className="text-xs text-slate-400">No comparable competitors found in this search.</p>
                )}
                {competitors && competitors.length > 0 && (
                    <div className="space-y-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Top local competitors</p>
                        {competitors.map(c => (
                            <div key={c.id} className="rounded-lg bg-slate-50 p-2 text-xs">
                                <div className="font-semibold text-slate-800">{c.name}</div>
                                <div className="mt-1 flex flex-wrap gap-1.5 text-slate-500">
                                    <span>{c.reviewCount ?? 0} reviews</span>
                                    {c.website && <span>· has a website</span>}
                                    {c.instagram && <span>· on Instagram</span>}
                                    {c.facebook && <span>· on Facebook</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Section>

            <Section title="Status & notes" reaction="notes" leadId={lead.id}>
                <select
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-sm text-slate-700"
                    value={status}
                    disabled={isSavingStatus}
                    onChange={(e) => saveStatus(e.target.value as LeadStatus, notes)}
                >
                    <option value="NEW">New</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="REPLIED">Replied</option>
                    <option value="WON">Won</option>
                    <option value="LOST">Lost</option>
                </select>
                <textarea
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-xs text-slate-700"
                    placeholder="Notes…"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    onBlur={() => saveStatus(status, notes)}
                    disabled={isSavingStatus}
                />
                {statusError && <p className="mt-1 text-xs text-red-600">{statusError}</p>}
            </Section>

            <Section title="Add to list" reaction="lists" leadId={lead.id}>
                {lists === null && (
                    <button
                        className="w-full rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                        onClick={loadLists}
                    >
                        Load my lists
                    </button>
                )}
                {lists !== null && lists.length === 0 && (
                    <p className="text-xs text-slate-400">
                        No lists yet — create one from the <a href="/lists" className="text-brand-700 hover:underline">Lists page</a>.
                    </p>
                )}
                {lists !== null && lists.length > 0 && (
                    <div className="flex items-center gap-2">
                        <select
                            className="flex-1 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-xs text-slate-700"
                            value={selectedListId}
                            onChange={(e) => setSelectedListId(e.target.value)}
                        >
                            <option value="">Choose a list…</option>
                            {lists.map(l => (
                                <option key={l.id} value={l.id}>{l.name}</option>
                            ))}
                        </select>
                        <button
                            className="rounded-lg border border-brand-200 bg-surface px-2 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={!selectedListId || isAddingToList}
                            onClick={addToList}
                        >
                            {isAddingToList ? '…' : listMessage || 'Add'}
                        </button>
                    </div>
                )}
            </Section>
        </div>
    );
}
