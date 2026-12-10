import { useEffect, useRef, useState } from 'react';
import { DARK_MODE_QUERY, THEME_STORAGE_KEY, type Theme } from '../lib/theme';

export default function ThemeToggle() {
    const [theme, setTheme] = useState<Theme>('light');
    const preference = useRef<Theme | null>(null);

    function showTheme(next: Theme) {
        document.documentElement.dataset.theme = next;
        setTheme(next);
    }

    useEffect(() => {
        const system = window.matchMedia(DARK_MODE_QUERY);
        try {
            const saved = localStorage.getItem(THEME_STORAGE_KEY);
            if (saved === 'light' || saved === 'dark') preference.current = saved;
        } catch {
            // The theme still works when browser storage is unavailable.
        }

        const followPreference = () => showTheme(preference.current ?? (system.matches ? 'dark' : 'light'));
        const syncPreference = (event: StorageEvent) => {
            if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
            preference.current = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
            followPreference();
        };
        followPreference();
        system.addEventListener('change', followPreference);
        window.addEventListener('storage', syncPreference);
        return () => {
            system.removeEventListener('change', followPreference);
            window.removeEventListener('storage', syncPreference);
        };
    }, []);

    function toggle() {
        const next = theme === 'dark' ? 'light' : 'dark';
        preference.current = next;
        showTheme(next);
        try {
            localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
            // Keep the in-memory choice for this visit.
        }
    }

    return (
        <button type="button" aria-pressed={theme === 'dark'} onClick={toggle}
            className="btn-outline min-h-11 gap-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
            <span aria-hidden="true" className="theme-icon-light">☾</span>
            <span aria-hidden="true" className="theme-icon-dark">☀</span>
            Dark mode
        </button>
    );
}
