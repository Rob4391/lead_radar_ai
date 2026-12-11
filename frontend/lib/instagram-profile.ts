const instagramRoutes = /^(?:accounts|about|developer|direct|explore|p|reel|reels|stories|tv|web)$/i;

export function parseInstagramLink(value?: string | null) {
    if (!value) return null;

    try {
        const url = new URL(value);
        const host = url.hostname.replace(/^(?:www|m)\./, '');
        if (host !== 'instagram.com' || !['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password) {
            return null;
        }
        const handle = url.pathname.slice(1).replace(/\/$/, '');
        const profileUrl = /^[a-z\d._]{1,30}$/i.test(handle) && !instagramRoutes.test(handle)
            ? `https://www.instagram.com/${handle}/`
            : null;
        return { profileUrl };
    } catch {
        return null;
    }
}
