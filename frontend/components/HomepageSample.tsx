import { useState } from 'react';

const samples = [
    {
        id: 'gulmohar',
        name: 'Gulmohar Cafe',
        location: 'Ahmedabad, Gujarat',
        category: 'Cafe',
        website: 'gulmoharcafe.example',
        rating: 4.4,
        score: 65,
        page: '/menu',
        brokenLink: '/reserve-a-table',
        outreach: 'Hi Gulmohar Cafe team, I noticed the reservation link on your menu page leads to a 404. I can repair the link and check that guests can book from their phones. Would you like me to send a quote?',
        quote: 'Repair the reservation link and test the booking path on desktop and mobile.\n\nFixed fee: ₹3,500\nDelivery: 2 working days',
    },
    {
        id: 'neem',
        name: 'Neem Grove Dental',
        location: 'Pune, Maharashtra',
        category: 'Dental clinic',
        website: 'neemgrovedental.example',
        rating: 4.7,
        score: 55,
        page: '/services',
        brokenLink: '/book-appointment',
        outreach: 'Hi Neem Grove Dental team, the appointment link on your services page returns a 404. I can reconnect it to your booking form and check the path on desktop and mobile. Would a short quote help?',
        quote: 'Restore the appointment link and test the booking form from the services page.\n\nFixed fee: ₹4,500\nDelivery: 2 working days',
    },
    {
        id: 'lotus',
        name: 'Lotus Lane Studio',
        location: 'Jaipur, Rajasthan',
        category: 'Yoga studio',
        website: 'lotuslanestudio.example',
        rating: 4.2,
        score: 70,
        page: '/classes',
        brokenLink: '/trial-class',
        outreach: 'Hi Lotus Lane Studio team, the trial class link on your classes page returns a 404. I can fix it and check that new students can reach the signup page from a phone. Would you like a quote?',
        quote: 'Repair the trial class signup link and verify the signup path on desktop and mobile.\n\nFixed fee: ₹3,000\nDelivery: 1 working day',
    },
] as const;

type SampleId = typeof samples[number]['id'];
type DraftField = 'outreach' | 'quote';

const auditFinding = 'Broken link (404)';
const sampleCsv = [
    ['Business name', 'Location', 'Category', 'Website', 'Google rating', 'Opportunity score', 'Audit finding', 'Source page', 'Broken destination'],
    ...samples.map(sample => [
        sample.name, sample.location, sample.category, 'https://' + sample.website, sample.rating, sample.score,
        auditFinding, sample.page, sample.brokenLink,
    ]),
].map(row => row.map(value => typeof value === 'number' ? value : '"' + value.replace(/"/g, '""') + '"').join(',')).join('\r\n');

export default function HomepageSample() {
    const [selectedId, setSelectedId] = useState<SampleId>(samples[0].id);
    const [drafts, setDrafts] = useState<Partial<Record<SampleId, Partial<Record<DraftField, string>>>>>({});
    const lead = samples.find(sample => sample.id === selectedId) ?? samples[0];
    const draft = drafts[lead.id];

    function edit(field: DraftField, value: string) {
        setDrafts(current => ({
            ...current,
            [lead.id]: { ...current[lead.id], [field]: value },
        }));
    }

    return (
        <section id="sample-demo" aria-labelledby="sample-heading" className="card mt-8 scroll-mt-6">
            <h2 id="sample-heading" className="text-2xl font-extrabold tracking-tight text-slate-900">Try a sample lead</h2>
            <p className="mt-2 text-sm text-slate-600">These businesses and audit results are fictional. Edits stay on this page until you reload.</p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <h3 id="sample-results-heading" className="font-semibold text-slate-900">Sample results <span className="ml-1 text-sm font-normal text-slate-600">({samples.length})</span></h3>
                <a className="btn-outline text-sm" download="lead-radar-sample.csv"
                    href={'data:text/csv;charset=utf-8,' + encodeURIComponent(sampleCsv)}>
                    Download sample CSV
                </a>
            </div>
            <table role="table" aria-labelledby="sample-results-heading" className="mt-3 block w-full table-fixed rounded-xl border-slate-200 text-left text-sm md:table md:border">
                <thead role="rowgroup" className="sr-only bg-slate-50 text-slate-600 md:not-sr-only md:table-header-group">
                    <tr role="row">
                        <th role="columnheader" scope="col" className="w-[29%] px-3 py-2">Business name</th>
                        <th role="columnheader" scope="col" className="w-[24%] px-3 py-2">Website</th>
                        <th role="columnheader" scope="col" className="w-[13%] px-3 py-2">Google rating</th>
                        <th role="columnheader" scope="col" className="w-[15%] px-3 py-2">Opportunity score</th>
                        <th role="columnheader" scope="col" className="w-[19%] px-3 py-2">Audit finding</th>
                    </tr>
                </thead>
                <tbody role="rowgroup" className="grid gap-2 md:table-row-group">
                    {samples.map(sample => (
                        <tr role="row" key={sample.id} onClick={() => setSelectedId(sample.id)}
                            className={`grid cursor-pointer grid-cols-2 gap-x-3 gap-y-2 rounded-xl border p-3 align-top transition hover:bg-brand-50 md:table-row md:border-x-0 md:border-b-0 md:p-0 ${sample.id === selectedId ? 'border-brand-600 bg-brand-50 md:border-slate-200' : 'border-slate-200'}`}>
                            <td role="cell" className="col-span-2 min-w-0 md:p-3">
                                <button type="button" aria-pressed={sample.id === selectedId} aria-controls="sample-lead-details"
                                    className="inline-flex min-h-11 items-center rounded text-left font-semibold text-brand-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 md:min-h-0">
                                    {sample.name}
                                </button>
                                <div className="text-xs text-slate-600">{sample.category} · {sample.location}</div>
                            </td>
                            <td role="cell" className="col-span-2 break-all md:p-3"><span className="mr-2 text-xs font-semibold text-slate-600 md:hidden">Website</span>{sample.website}</td>
                            <td role="cell" className="md:p-3"><span className="block text-xs font-semibold text-slate-600 md:hidden">Google rating</span>{sample.rating}/5</td>
                            <td role="cell" className="md:p-3"><span className="block text-xs font-semibold text-slate-600 md:hidden">Opportunity score</span>{sample.score}/100</td>
                            <td role="cell" className="col-span-2 md:p-3"><span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-800">{auditFinding}</span></td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div id="sample-lead-details" className="mt-6 min-w-0">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 aria-live="polite" className="font-semibold text-slate-900">{lead.name} website audit</h3>
                        <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-800">404 · Page missing</span>
                    </div>
                    <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="text-slate-600">Page where the link was found</dt>
                            <dd className="mt-1 break-all font-mono text-slate-900">{lead.page}</dd>
                        </div>
                        <div>
                            <dt className="text-slate-600">Broken destination</dt>
                            <dd className="mt-1 break-all font-mono text-slate-900">{lead.brokenLink}</dd>
                        </div>
                    </dl>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="block min-w-0 text-sm font-semibold text-slate-900">
                        Sample outreach
                        <textarea className="input mt-2 resize-y text-sm font-normal leading-relaxed" rows={7}
                            value={draft?.outreach ?? lead.outreach} onChange={event => edit('outreach', event.target.value)} />
                    </label>
                    <label className="block min-w-0 text-sm font-semibold text-slate-900">
                        Sample quote
                        <textarea className="input mt-2 resize-y text-sm font-normal leading-relaxed" rows={7}
                            value={draft?.quote ?? lead.quote} onChange={event => edit('quote', event.target.value)} />
                    </label>
                </div>
            </div>
        </section>
    );
}
