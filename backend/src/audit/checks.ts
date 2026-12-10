export function isWebsiteOld(
    earliestSnapshotTimestamp: string | null,
    now: Date = new Date(),
): { ageYears: number | null; isOld: boolean } {
    if (!earliestSnapshotTimestamp || earliestSnapshotTimestamp.length < 8) {
        return { ageYears: null, isOld: false };
    }
    const year = Number(earliestSnapshotTimestamp.slice(0, 4));
    const month = Number(earliestSnapshotTimestamp.slice(4, 6)) - 1;
    const day = Number(earliestSnapshotTimestamp.slice(6, 8));
    const snapshotDate = new Date(year, month, day);
    const ageYears = (now.getTime() - snapshotDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    return { ageYears: Math.round(ageYears * 10) / 10, isOld: ageYears >= 5 };
}

// HTML5 allows unquoted attribute values (<meta name=viewport ...>, <a href=/about>),
// which minified sites use a lot. Requiring quotes misreported such sites as not
// mobile-friendly and silently skipped their links in the broken-link check.
export function hasViewportMetaTag(html: string): boolean {
    return /<meta\b[^>]*\bname\s*=\s*["']?viewport["'\s>/]/i.test(html);
}

export function isSlowLoad(loadTimeMs: number, thresholdMs = 3000): boolean {
    return loadTimeMs > thresholdMs;
}

export function classifyPerformanceScore(score: number | null, threshold = 0.5): boolean | null {
    if (score === null || score === undefined) return null;
    return score < threshold;
}

export function* anchorHrefs(html: string): Generator<string> {
    const tags = /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title)\b(?:"[^"]*"|'[^']*'|[^'">])*?>[\s\S]*?(?:<\/\1\s*>|$)|<[a-z](?:"[^"]*"|'[^']*'|[^'">])*?>/gi;
    const attributes = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g;
    for (const [tag] of html.matchAll(tags)) {
        if (!/^<a[\s>]/i.test(tag)) continue;
        const href = Array.from(tag.slice(2, -1).matchAll(attributes)).find(([, name]) => name.toLowerCase() === 'href');
        if (!href) continue;
        const value = (href[2] ?? href[3] ?? href[4] ?? '').trim();
        if (!value || /["'<>]|&(?:quot|apos|lt|gt|#(?:34|39|60|62)|#x(?:22|27|3c|3e));/i.test(value)) continue;
        yield value.replace(/&(?:amp|#38|#x26);/gi, '&');
    }
}

export function extractInternalLinks(html: string, baseUrl: string, limit = 5): string[] {
    const base = new URL(baseUrl);
    base.hash = '';
    const links = new Set<string>();
    for (const href of anchorHrefs(html)) {
        if (links.size >= limit) break;
        try {
            const resolved = new URL(href, base);
            resolved.hash = '';
            if ((resolved.protocol === 'http:' || resolved.protocol === 'https:') &&
                resolved.hostname === base.hostname && !resolved.username && !resolved.password && resolved.href !== base.href) {
                links.add(resolved.href);
            }
        } catch {
            // ignore invalid/unparsable hrefs (mailto:, javascript:, etc.)
        }
    }
    return Array.from(links);
}
