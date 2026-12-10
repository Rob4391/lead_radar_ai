import { useMemo, useState, type FormEvent } from 'react';
import { citiesByState, suggestCityCorrections } from '../lib/india-city-suggestions';

interface SearchEntry {
    state: string;
    city: string;
    category: string;
}

const states = Object.keys(citiesByState);
const recentSearchKey = 'lead-radar-recent-searches';
const recentSearchLimit = 5;
const maxFieldLength = 80;

function searchLocation({ city, state }: SearchEntry) {
    const name = city.trim();
    return state && name.toLowerCase() !== state.toLowerCase() ? `${name}, ${state}` : name;
}

function readRecentSearches(): SearchEntry[] {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(recentSearchKey) ?? '[]');
        if (!Array.isArray(stored)) return [];
        return stored.filter((entry): entry is SearchEntry =>
            entry && typeof entry.city === 'string' && entry.city.trim() &&
            typeof entry.category === 'string' && entry.category.trim() &&
            (entry.state === '' || states.includes(entry.state)) &&
            searchLocation(entry).length <= maxFieldLength && entry.category.length <= maxFieldLength
        ).slice(0, recentSearchLimit);
    } catch {
        return [];
    }
}

export default function HomepageSearch() {
    const [entry, setEntry] = useState<SearchEntry>({ state: '', city: '', category: '' });
    const [recent, setRecent] = useState<SearchEntry[]>([]);
    const [showRecent, setShowRecent] = useState(false);
    const cityQuery = entry.city.trim().toLowerCase();
    const suggestedCities = (citiesByState[entry.state] ?? []).filter(city =>
        city.toLowerCase().includes(cityQuery)
    ).slice(0, 20);
    const corrections = useMemo(() => suggestCityCorrections(cityQuery, entry.state), [cityQuery, entry.state]);
    const showCorrections = !showRecent && corrections.length > 0;

    function submit(event: FormEvent<HTMLFormElement>) {
        const search = { ...entry, city: entry.city.trim(), category: entry.category.trim() };
        if (!search.city || !search.category) {
            event.preventDefault();
            return;
        }
        const saved = readRecentSearches().filter(item =>
            searchLocation(item).toLowerCase() !== searchLocation(search).toLowerCase() ||
            item.category.toLowerCase() !== search.category.toLowerCase()
        );
        try {
            localStorage.setItem(recentSearchKey, JSON.stringify([search, ...saved].slice(0, recentSearchLimit)));
        } catch {
            // Browsers that block storage can still submit searches.
        }
    }

    return (
        <form action="/search" method="get" onSubmit={submit} className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="min-w-0 text-sm font-semibold text-slate-700">
                State or union territory
                <select className="input mt-1 font-normal" value={entry.state} onChange={event => {
                    setEntry(current => ({ ...current, state: event.target.value, city: '' }));
                    setShowRecent(false);
                }}>
                    <option value="">All India</option>
                    {states.map(state => <option key={state} value={state}>{state}</option>)}
                </select>
            </label>
            <div className="min-w-0" onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setShowRecent(false);
            }}>
                <label htmlFor="search-city" className="text-sm font-semibold text-slate-700">City</label>
                <input id="search-city" className="input mt-1" value={entry.city} placeholder="e.g. Ahmedabad"
                    required pattern={'.*\\S.*'} autoComplete="off"
                    aria-describedby={showCorrections ? 'city-spelling-hint' : undefined}
                    maxLength={maxFieldLength - (entry.state ? entry.state.length + 2 : 0)}
                    list={entry.state && !showRecent ? 'india-city-options' : undefined}
                    onFocus={() => {
                        const saved = readRecentSearches();
                        setRecent(saved);
                        setShowRecent(saved.length > 0);
                    }}
                    onKeyDown={event => { if (event.key === 'Escape') setShowRecent(false); }}
                    onChange={event => {
                        setEntry(current => ({ ...current, city: event.target.value }));
                        setShowRecent(false);
                    }} />
                <datalist id="india-city-options">
                    {suggestedCities.map(city => <option key={city} value={city} />)}
                </datalist>
                {showRecent && (
                    <div className="mt-2 rounded-lg border border-slate-200 bg-surface p-2">
                        <p className="px-2 py-1 text-xs font-semibold text-slate-600">Recent searches</p>
                        {recent.map(item => (
                            <button key={JSON.stringify(item)} type="button" className="block min-h-11 w-full rounded-md px-2 py-2 text-left text-sm text-slate-900 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
                                onClick={() => {
                                    setEntry(item);
                                    setShowRecent(false);
                                }}>
                                <span className="block break-words">{searchLocation(item)}</span>
                                <span className="block break-words text-xs text-slate-600">{item.category}</span>
                            </button>
                        ))}
                    </div>
                )}
                {showCorrections && (
                    <div className="mt-2 rounded-lg border border-amber-100 bg-amber-100 p-2 text-amber-700">
                        <p id="city-spelling-hint" className="px-2 py-1 text-xs font-semibold">Did you mean one of these cities?</p>
                        {corrections.map(place => (
                            <button key={`${place.state}:${place.city}`} type="button"
                                className="block min-h-11 w-full break-words rounded-md px-2 py-2 text-left text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
                                onClick={() => setEntry(current => ({ ...current, ...place }))}>
                                {searchLocation({ ...entry, ...place })}
                            </button>
                        ))}
                    </div>
                )}
                <input type="hidden" name="city" value={entry.city.trim() ? searchLocation(entry) : ''} />
            </div>
            <label className="min-w-0 text-sm font-semibold text-slate-700">
                Business category
                <input className="input mt-1 font-normal" type="text" placeholder="e.g. Dentist"
                    value={entry.category} required pattern={'.*\\S.*'} maxLength={maxFieldLength}
                    onChange={event => setEntry(current => ({ ...current, category: event.target.value }))} />
                <input type="hidden" name="category" value={entry.category.trim()} />
            </label>
            <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-3">
                <button className="btn" type="submit">Search leads</button>
                <a className="btn-outline whitespace-nowrap" href="#sample-demo">Try a sample</a>
            </div>
        </form>
    );
}
