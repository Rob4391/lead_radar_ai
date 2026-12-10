import { anchorHrefs } from './checks';

const EMAIL = /(?<![\w.!#$%&'*+/=?^{}|~-])[\w.!#$%&'*+/=?^{}|~-]{1,64}@(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.){1,10}[a-z]{2,63}\b/gi;
const INSTAGRAM_ROUTES = /^(?:accounts|about|developer|direct|explore|p|reel|reels|stories|tv|web)$/i;
const FACEBOOK_ROUTES = /^(?:about|dialog|events|groups|help|login|marketplace|photo|plugins|reel|share|sharer|stories|watch)(?:\.php)?$/i;

function socialProfile(href: string, baseUrl: string) {
    let url: URL;
    try {
        url = new URL(href, baseUrl);
    } catch {
        return null;
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password) return null;

    const host = url.hostname.replace(/^(?:www|m)\./, '');
    const path = url.pathname.replace(/\/$/, '').slice(1);
    if (host === 'instagram.com' && /^[a-z\d._]{1,30}$/i.test(path) && !INSTAGRAM_ROUTES.test(path)) {
        return { platform: 'instagram' as const, url: 'https://www.instagram.com/' + path };
    }
    if (host === 'facebook.com') {
        const id = url.searchParams.get('id');
        if (path === 'profile.php' && id && /^\d+$/.test(id)) {
            return { platform: 'facebook' as const, url: 'https://www.facebook.com/profile.php?id=' + id };
        }
        if ((/^[a-z\d.]+$/i.test(path) && !FACEBOOK_ROUTES.test(path)) ||
            /^(?:people|pages)\/[a-z\d._-]+\/\d+$/i.test(path)) {
            return { platform: 'facebook' as const, url: 'https://www.facebook.com/' + path };
        }
    }
    return null;
}

export function extractHomepageContacts(html: string, baseUrl: string) {
    const emails = new Map<string, string>();
    const addEmails = (text: string) => {
        for (const [email] of text.replace(/&(?:commat|#0*64|#x0*40);/gi, '@').matchAll(EMAIL)) {
            if (emails.size >= 20) break;
            const key = email.toLowerCase();
            if (!emails.has(key)) emails.set(key, email);
        }
    };

    const social: { instagram?: string; facebook?: string } = {};
    for (const href of anchorHrefs(html)) {
        if (/^mailto:/i.test(href)) {
            try {
                addEmails(decodeURIComponent(href.slice(7).split('?')[0]));
            } catch {
                // Ignore malformed percent escapes in mailto links.
            }
            continue;
        }
        const profile = socialProfile(href, baseUrl);
        if (profile) social[profile.platform] ??= profile.url;
    }

    const text = html.replace(/<!--[\s\S]*?(?:-->|$)|<(script|style|head|template|textarea)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)|<\/?[a-z](?:"[^"]*"|'[^']*'|[^'">])*?>/gi, ' ');
    addEmails(text);
    return { ...social, emails: [...emails.values()] };
}
