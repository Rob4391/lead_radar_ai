import indiaCities from '../data/india-cities.json';

export const citiesByState: Record<string, string[]> = indiaCities;

function normalize(value: string) {
    return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

const cityNames = Object.entries(citiesByState).flatMap(([state, cities]) =>
    cities.map(city => ({ city, state, normalized: normalize(city) }))
);

// Count character insertions, removals, replacements, and adjacent swaps.
function spellingDistance(typed: string, name: string) {
    let previous = Array.from({ length: name.length + 1 }, (_, index) => index);
    let beforePrevious: number[] = [];

    for (let i = 1; i <= typed.length; i++) {
        const current = [i];
        for (let j = 1; j <= name.length; j++) {
            const cost = typed[i - 1] === name[j - 1] ? 0 : 1;
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
            if (i > 1 && j > 1 && typed[i - 1] === name[j - 2] && typed[i - 2] === name[j - 1]) {
                current[j] = Math.min(current[j], beforePrevious[j - 2] + 1);
            }
        }
        beforePrevious = previous;
        previous = current;
    }

    return previous[name.length];
}

export function suggestCityCorrections(input: string, state: string): { city: string; state: string }[] {
    const query = normalize(input);
    if (query.length < 4 || query.length > 80) return [];

    const candidates = state ? cityNames.filter(place => place.state === state) : cityNames;
    // Partial words belong in autocomplete. Only flag a close misspelling
    // when the regular picker wouldn't find a match.
    if (candidates.some(place => place.normalized.includes(query))) return [];

    const maxDistance = query.length >= 7 ? 2 : 1;
    return candidates
        .filter(place => Math.abs(place.normalized.length - query.length) <= maxDistance)
        .map(place => ({ ...place, distance: spellingDistance(query, place.normalized) }))
        .filter(place => place.distance <= maxDistance)
        .sort((a, b) => a.distance - b.distance || a.city.localeCompare(b.city) || a.state.localeCompare(b.state))
        .slice(0, 3)
        .map(({ city, state }) => ({ city, state }));
}
