export const LEAD_CSV_HEADER = [
    'name', 'phone', 'website', 'emails', 'urls', 'titles',
    'city', 'category', 'reviewCount', 'instagram', 'facebook', 'score',
    'coldEmail', 'linkedinMessage', 'whatsappMessage', 'rating',
];

export interface CsvLead {
    name?: string | null;
    phone?: string | null;
    website?: string | null;
    emails?: string[] | null;
    urls?: string[] | null;
    titles?: string[] | null;
    city?: string | null;
    category?: string | null;
    reviewCount?: number | null;
    rating?: number | null;
    instagram?: string | null;
    facebook?: string | null;
    score?: number | null;
    coldEmail?: string | null;
    linkedinMessage?: string | null;
    whatsappMessage?: string | null;
}

function escapeCsvField(value: string): string {
    return `"${value.replace(/\n/g, ' ').replace(/"/g, '""')}"`;
}

export function leadExportFields(lead: CsvLead): (string | number)[] {
    return [
        lead.name || '',
        lead.phone || '',
        lead.website || '',
        (lead.emails || []).join(';'),
        (lead.urls || []).join(';'),
        (lead.titles || []).join(';'),
        lead.city || '',
        lead.category || '',
        lead.reviewCount ?? '',
        lead.instagram || '',
        lead.facebook || '',
        lead.score ?? '',
        lead.coldEmail || '',
        lead.linkedinMessage || '',
        lead.whatsappMessage || '',
        lead.rating ?? '',
    ];
}

export function leadToCsvRow(lead: CsvLead): string {
    return leadExportFields(lead).map(v => escapeCsvField(String(v))).join(',');
}
