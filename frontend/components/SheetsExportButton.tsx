import Script from 'next/script';
import { useRef, useState } from 'react';
import { useAuth } from '@clerk/nextjs';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_SHEETS_CLIENT_ID;
const SCOPE = 'https://www.googleapis.com/auth/drive.file';

async function sheetsError(response: Response): Promise<string> {
    const body = await response.json().catch(() => null);
    const details: { reason?: string; metadata?: { service?: string } }[] = body?.error?.details ?? [];
    const info = Array.isArray(details)
        ? details.find(detail => typeof detail?.reason === 'string' && /^[A-Z][A-Z0-9_]+$/.test(detail.reason))
        : undefined;
    if (info?.reason === 'SERVICE_DISABLED') {
        const service = info.metadata?.service === 'drive.googleapis.com' ? 'Google Drive API' : 'Google Sheets API';
        return `Enable the ${service} in the Google Cloud project that owns the OAuth client, then try again.`;
    }
    if (info?.reason === 'ACCESS_TOKEN_SCOPE_INSUFFICIENT') {
        return 'Google did not grant the file access needed for export. Try again and approve the requested access.';
    }
    if (response.status === 403) {
        const code = info?.reason ?? 'PERMISSION_DENIED';
        const message = typeof body?.error?.message === 'string' ? body.error.message.slice(0, 300) : '';
        return `Google denied spreadsheet creation (${code}). ${message}`.trim();
    }
    return `Google Sheets could not create the spreadsheet (HTTP ${response.status}).`;
}

interface GoogleOAuth {
    initTokenClient(config: {
        client_id: string;
        scope: string;
        include_granted_scopes: boolean;
        callback: (response: { access_token?: string; scope?: string }) => void;
        error_callback: () => void;
    }): { requestAccessToken(): void };
}

export default function SheetsExportButton({ city, category, disabled }: {
    city?: string | string[];
    category?: string | string[];
    disabled: boolean;
}) {
    const { getToken } = useAuth();
    const [ready, setReady] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [sheet, setSheet] = useState('');
    const exporting = useRef(false);
    if (!CLIENT_ID) return null;
    const clientId = CLIENT_ID;

    function finish(message = '') {
        exporting.current = false;
        setBusy(false);
        setError(message);
    }

    function exportToSheets() {
        if (exporting.current) return;
        const oauth = (window as Window & { google?: { accounts: { oauth2: GoogleOAuth } } }).google?.accounts.oauth2;
        if (!oauth) {
            finish('Google sign-in could not load. Refresh and try again.');
            return;
        }

        exporting.current = true;
        setBusy(true);
        setError('');
        setSheet('');
        try {
            oauth.initTokenClient({
                client_id: clientId,
                scope: SCOPE,
                include_granted_scopes: false,
                error_callback: () => finish('Google authorization was interrupted. Try again.'),
                callback: async ({ access_token, scope }) => {
                    if (!access_token || !scope?.split(/\s+/).includes(SCOPE)) {
                        finish('Google Sheets access was declined. Try again to grant access.');
                        return;
                    }
                    try {
                        const query = new URLSearchParams();
                        if (city) query.set('city', String(city));
                        if (category) query.set('category', String(category));
                        const sessionToken = await getToken();
                        if (!sessionToken) throw new Error('Your Lead Radar session expired. Sign in again, then retry the export.');
                        const response = await fetch('/api/proxy/leads/export/sheets?' + query, {
                            cache: 'no-store',
                            headers: { Authorization: 'Bearer ' + sessionToken },
                        });
                        if (response.status === 401 || response.headers.get('x-clerk-auth-status') === 'signed-out') {
                            throw new Error('Your Lead Radar session expired. Sign in again, then retry the export.');
                        }
                        if (!response.ok) throw new Error(`Could not load the leads for export (HTTP ${response.status}).`);
                        const { rows }: { rows: (string | number)[][] } = await response.json();
                        if (rows.length < 2) throw new Error('There are no leads to export.');

                        const title = ['Lead Radar', city, category].filter(Boolean).join(' - ');
                        const result = await fetch('https://sheets.googleapis.com/v4/spreadsheets?fields=spreadsheetId', {
                            method: 'POST',
                            headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                properties: { title },
                                sheets: [{
                                    properties: { title: 'Leads', gridProperties: { frozenRowCount: 1 } },
                                    data: [{
                                        rowData: rows.map(row => ({
                                            values: row.map(value => ({
                                                userEnteredValue: typeof value === 'number' ? { numberValue: value } : { stringValue: value },
                                            })),
                                        })),
                                    }],
                                }],
                            }),
                        });
                        if (!result.ok) {
                            throw new Error(await sheetsError(result));
                        }
                        const { spreadsheetId } = await result.json();
                        if (typeof spreadsheetId !== 'string' || !/^[\w-]+$/.test(spreadsheetId)) {
                            throw new Error('Google Sheets did not return a spreadsheet link.');
                        }
                        setSheet('https://docs.google.com/spreadsheets/d/' + spreadsheetId + '/edit');
                        finish();
                    } catch (err) {
                        finish(err instanceof Error ? err.message : 'Google Sheets export failed.');
                    }
                },
            }).requestAccessToken();
        } catch {
            finish('Google authorization could not start. Try again.');
        }
    }

    return (
        <div>
            <Script src="https://accounts.google.com/gsi/client" onReady={() => setReady(true)}
                onError={() => setError('Google sign-in could not load. Refresh and try again.')} />
            <button type="button" className="btn-outline min-h-10 text-sm disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500"
                disabled={disabled || !ready || busy} onClick={exportToSheets}>
                {busy ? 'Exporting…' : 'Export to Google Sheets'}
            </button>
            {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
            {sheet && <a className="mt-2 block text-sm text-brand-700 underline" href={sheet} target="_blank" rel="noreferrer">Open spreadsheet</a>}
        </div>
    );
}
