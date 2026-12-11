import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface PlanInfo {
    plan: string;
    label: string;
    priceInRupees: number;
    searchLimit: number | null;
    periodDays: number;
    purchasable: boolean;
}

interface PlanStatus {
    plan: string | null;
    planLabel?: string;
    status: 'ACTIVE' | 'EXPIRED';
    searchLimit: number | null;
    remaining: number | null;
}

export default function Pricing() {
    const [plans, setPlans] = useState<PlanInfo[]>([]);
    const [status, setStatus] = useState<PlanStatus | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/proxy/billing/plans')
            .then(r => {
                if (!r.ok) throw new Error('Could not load plans.');
                return r.json();
            })
            .then(setPlans)
            .catch(() => setError('Could not load plans.'));
        fetch('/api/proxy/billing/status')
            .then(async r => {
                const data = await r.json();
                if (!r.ok) throw new Error(`status ${r.status}: ${data.message || data.error || JSON.stringify(data)}`);
                return data;
            })
            .then(setStatus)
            .catch((err: Error) => setError(`Could not load your plan status — ${err.message}`));
    }, []);

    const paymentEmail = process.env.NEXT_PUBLIC_UPI_PAYMENT_EMAIL?.trim();
    const paymentLink = paymentEmail
        ? `mailto:${paymentEmail}?subject=${encodeURIComponent('Freelancer UPI payment')}&body=${encodeURIComponent('Please send me the Lead Radar merchant UPI payment details.\n\nMy Lead Radar sign-in email: ')}`
        : null;

    return (
        <div className="min-h-screen bg-gradient-to-b from-brand-50 via-canvas to-canvas">
            <div className="mx-auto max-w-5xl px-6 py-8">
                <header className="flex items-center gap-3">
                    <Link href="/" aria-label="Lead Radar home" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-action to-action-hover text-sm font-extrabold text-white shadow-md">
                        LR
                    </Link>
                    <div>
                        <p className="font-bold leading-tight text-slate-900">Lead Radar</p>
                        <p className="text-sm text-slate-500">Pricing</p>
                    </div>
                </header>

                {status && status.plan && (
                    <p className="mt-6 rounded-lg border border-brand-100 bg-brand-50 px-4 py-2 text-sm text-brand-700">
                        Current plan: <strong>{status.planLabel ?? status.plan}</strong> ({status.status === 'ACTIVE' ? 'active' : 'expired'}) ·{' '}
                        {status.searchLimit === null ? 'unlimited searches' : `${status.remaining} of ${status.searchLimit} searches left this period`}
                        {status.plan === 'FREE' && ' — every account gets this automatically, no payment needed. See the Freelancer plan below for more searches.'}
                    </p>
                )}

                {error && <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

                <section className="mt-8 grid gap-4 sm:grid-cols-2" aria-label="India beta plans">
                    {plans.map(p => (
                        <div key={p.plan} className="card flex flex-col">
                            <h3 className="text-lg font-bold text-slate-900">{p.label}</h3>
                            <p className="mt-2 text-3xl font-extrabold text-brand-600">
                                ₹{p.priceInRupees.toLocaleString('en-IN')}
                                <span className="ml-1 text-sm font-normal text-slate-400">/ {p.periodDays} days</span>
                            </p>
                            <p className="mt-2 text-sm text-slate-500">
                                {p.searchLimit === null ? 'Unlimited new searches' : `${p.searchLimit} new searches every ${p.periodDays} days`}
                            </p>
                            <p className="mt-2 text-sm text-slate-600">
                                {p.purchasable ? `Pay by UPI for ${p.periodDays} days. We activate your plan after confirming payment. Renew manually.` : 'Included with your account.'}
                            </p>
                            <div className="mt-auto pt-6">
                                {p.purchasable ? (
                                    paymentLink ? (
                                        <a className="btn" href={paymentLink}>
                                            {status?.plan === p.plan ? 'Request UPI renewal' : 'Request UPI payment details'}
                                        </a>
                                    ) : (
                                        <p className="text-sm text-slate-600">UPI payments are currently unavailable.</p>
                                    )
                                ) : (
                                    <Link className="btn-outline" href="/">Search leads</Link>
                                )}
                            </div>
                        </div>
                    ))}
                </section>
            </div>
        </div>
    );
}
