import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import LeadCard, { type AuditResult } from '../components/LeadCard';
import SheetsExportButton from '../components/SheetsExportButton';
import { ReactionEmote } from '../components/ReactionEmote';

const auditFilters = {
    hasBrokenPages: { label: 'Broken links', value: true },
    mobileFriendly: { label: 'Mobile-friendly check failed', value: false },
    isOldWebsite: { label: 'Older website', value: true },
    isSlowLoad: { label: 'Slow load', value: true },
};

type AuditFilter = '' | keyof typeof auditFilters;
type SearchLead = React.ComponentProps<typeof LeadCard>['lead'];

function matchesAuditFilter(lead: SearchLead, filter: AuditFilter) {
    return !filter || (Boolean(lead.auditedAt) && lead[filter] === auditFilters[filter].value);
}

export default function Search() {
    const router = useRouter();
    const { city, category } = router.query;
    const [leads, setLeads] = useState<SearchLead[]>([]);
    const [auditFilter, setAuditFilter] = useState<AuditFilter>('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [limitReached, setLimitReached] = useState(false);
    const [usage, setUsage] = useState<any>(null);
    const visibleCount = leads.filter(lead => matchesAuditFilter(lead, auditFilter)).length;
    const canExport = !isLoading && !error && leads.length > 0;

    const updateAudit = (id: number, audit: AuditResult & { auditedAt: string }) => {
        setLeads(current => current.map(lead => lead.id === id ? { ...lead, ...audit } : lead));
    };

    useEffect(() => {
        fetch('/api/proxy/billing/status').then(r => (r.ok ? r.json() : null)).then(setUsage).catch(() => { });
    }, [leads]);

    useEffect(() => {
        if (!city && !category) return;
        const payload: any = {};
        if (city) payload.city = String(city);
        if (category) payload.category = String(category);
        setIsLoading(true);
        setError('');
        setLimitReached(false);
        let hitLimit = false;

        const pollJobStatus = (jobId: string) => {
            const poll = async () => {
                try {
                    const res = await fetch(`/api/proxy/leads/collect-status/${jobId}`);
                    const data = await res.json();

                    if (data.status === 'done') {
                        setLeads(data.leads || []);
                        setIsLoading(false);
                        return;
                    }

                    if (data.status === 'failed') {
                        setError(`Job failed: ${data.error}`);
                        setIsLoading(false);
                        return;
                    }

                    // Still processing, poll again in 500ms
                    setTimeout(poll, 500);
                } catch (err) {
                    setError('Error polling job status. Please try again.');
                    setIsLoading(false);
                }
            };
            poll();
        };

        // Trigger collection (backend will return existing DB rows if present or jobId for async)
        fetch(`/api/proxy/leads/collect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        })
            .then(async r => {
                const data = await r.json();
                if (!r.ok) {
                    if (r.status === 403) {
                        hitLimit = true;
                        setLimitReached(true);
                    }
                    throw new Error(data.message || data.error || 'Unable to collect leads.');
                }
                return data;
            })
            .then(data => {
                // If response is an array, leads are ready (cached)
                if (Array.isArray(data)) {
                    setLeads(data);
                    setIsLoading(false);
                    return;
                }
                // If response has jobId, job is queued - start polling
                if (data.jobId) {
                    pollJobStatus(data.jobId);
                    return;
                }
                // Fallback
                setLeads([]);
                setIsLoading(false);
            })
            .catch((err: Error) => {
                // A limit-reached error is real and final; don't mask it with a cached-results fallback.
                if (hitLimit) {
                    setError(err.message);
                    setIsLoading(false);
                    return;
                }
                // fallback to simple GET if POST fails
                const q = new URLSearchParams();
                if (city) q.set('city', String(city));
                if (category) q.set('category', String(category));
                fetch(`/api/proxy/leads?${q.toString()}`)
                    .then(async r => {
                        const data = await r.json();
                        if (!r.ok) throw new Error(data.message || data.error || 'Unable to load leads.');
                        return data;
                    })
                    .then(data => setLeads(Array.isArray(data) ? data : data.value || []))
                    .catch(() => setError('We could not load leads right now. Please try again.'))
                    .finally(() => setIsLoading(false));
            });
    }, [city, category]);

    return (
        <div className="min-h-screen bg-gradient-to-b from-brand-50 via-canvas to-canvas">
            <div className="mx-auto max-w-5xl px-6 py-8">
                <header className="flex flex-wrap items-center gap-3">
                    <Link href="/" aria-label="Lead Radar home" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-action to-action-hover text-sm font-extrabold text-white shadow-md">
                        LR
                    </Link>
                    <div>
                        <p className="font-bold leading-tight text-slate-900">Lead Radar</p>
                        <p className="text-sm text-slate-500">Search results</p>
                    </div>
                    <Link href="/lists" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand-700">
                        <ReactionEmote reaction="lists" size={18} />
                        My Lists
                    </Link>
                    {usage && (
                        <Link href="/pricing" className="text-xs font-medium text-slate-400 hover:text-brand-700">
                            {usage.searchLimit === null ? 'Unlimited searches' : `${usage.remaining ?? 0}/${usage.searchLimit} searches left`}
                        </Link>
                    )}
                </header>

                <section className="mt-6">
                    <div className="card">
                        <dl className="grid max-w-lg grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-x-3 sm:gap-x-6">
                            <div className="min-w-0">
                                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">City</dt>
                                <dd className="mt-1 break-words font-semibold capitalize text-slate-900">{city || '—'}</dd>
                            </div>
                            <div className="min-w-0">
                                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Category</dt>
                                <dd className="mt-1 break-words font-semibold capitalize text-slate-900">{category || '—'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Results</dt>
                                <dd className="mt-1 font-semibold tabular-nums text-slate-900">
                                    {isLoading || error ? '—' : auditFilter ? `${visibleCount} of ${leads.length}` : leads.length}
                                </dd>
                            </div>
                        </dl>
                        <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-slate-200 pt-4">
                            <button type="button" className="btn min-h-10 text-sm disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 disabled:shadow-none"
                                disabled={!canExport} onClick={() => {
                                const q = new URLSearchParams();
                                if (city) q.set('city', String(city));
                                if (category) q.set('category', String(category));
                                window.location.href = `/api/proxy/leads/export?${q.toString()}`;
                            }}>{auditFilter ? 'Export all results' : 'Export CSV'}</button>
                            <SheetsExportButton city={city} category={category} disabled={!canExport} />
                        </div>

                        {!isLoading && !error && leads.length > 0 && (
                            <div className="mt-4">
                                <label htmlFor="audit-filter" className="block text-sm font-medium text-slate-700">Website audit issue</label>
                                <select
                                    id="audit-filter"
                                    className="mt-1 rounded-lg border border-slate-200 bg-surface px-3 py-2 text-sm text-slate-700"
                                    value={auditFilter}
                                    onChange={event => setAuditFilter(event.target.value as AuditFilter)}
                                >
                                    <option value="">All leads</option>
                                    {Object.entries(auditFilters).map(([value, filter]) => (
                                        <option value={value} key={value}>{filter.label}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {isLoading && (
                                <div className="col-span-full rounded-xl border border-brand-100 bg-brand-50/60 p-8 text-center text-brand-700">
                                    Finding businesses in {city || 'your area'}...
                                </div>
                            )}
                            {!isLoading && error && (
                                <div className="col-span-full rounded-xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
                                    <p>{error}</p>
                                    {limitReached && (
                                        <Link href="/pricing" className="btn mt-4 inline-block">
                                            Upgrade plan
                                        </Link>
                                    )}
                                </div>
                            )}
                            {!isLoading && !error && leads.length === 0 && (
                                <div className="col-span-full rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                                    No leads yet — try a broader search.
                                </div>
                            )}
                            {!isLoading && !error && auditFilter && leads.length > 0 && visibleCount === 0 && (
                                <div className="col-span-full rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
                                    No audited leads match this issue. Choose All leads to run more audits.
                                </div>
                            )}
                            {!isLoading && !error && leads.map(lead => (
                                <LeadCard
                                    key={lead.id}
                                    lead={lead}
                                    hidden={!matchesAuditFilter(lead, auditFilter)}
                                    onAudit={audit => updateAudit(lead.id, audit)}
                                />
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
