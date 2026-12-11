import { Head, Html, Main, NextScript } from 'next/document';
import { DARK_MODE_QUERY, THEME_STORAGE_KEY } from '../lib/theme';

const initializeTheme = `(() => {
    let preference;
    try { preference = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch {}
    const theme = preference === 'light' || preference === 'dark'
        ? preference
        : matchMedia(${JSON.stringify(DARK_MODE_QUERY)}).matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
})();`;

export default function Document() {
    return (
        <Html lang="en">
            <Head>
                <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
            </Head>
            <body>
                <Main />
                <NextScript />
            </body>
        </Html>
    );
}
