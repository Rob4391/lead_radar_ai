import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type ReactionAsset = string | { glyph: string; animated?: string; still?: string } | { glyph: string; emoteId: string };

function noto(code: string, glyph: string): ReactionAsset {
    return { glyph, animated: `https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/512.webp` };
}

function community(id: string, glyph: string): ReactionAsset {
    return { glyph, emoteId: id };
}

const pepeWave = {
    glyph: '💬',
    animated: 'https://cdn.discordapp.com/emojis/811945561661898782.gif',
    still: 'https://cdn.discordapp.com/emojis/811945561661898782.png',
};

const reactionPools = {
    opportunity: ['🎯', '⭐', '🔦', noto('1f4a1', '💡'), community('5d38aaa592fc550c2d5996b8', '⭐')],
    outreach: [
        '📣', '💬', '🤝', community('5b77ac3af7bddc567b1d5fb2', '🎧'),
        { glyph: '💬', animated: 'https://emotes.io/discord-emoji/pepe_chatting.gif' }, pepeWave,
    ],
    write: ['✍️', '⌨️', '📝', community('5ba6d5ba6ee0c23989d52b10', '⌨️')],
    message: ['💬', '✉️', '📨', '🗨️', pepeWave],
    audit: [
        '🔍', '🕵️', '🔎', noto('1f440', '👀'), community('5d7eefb7c0652668c9e4d394', '🔍'),
        { glyph: '🔎', still: 'https://cdn3.emoji.gg/emojis/7350-pepeinspect.png' },
    ],
    proposal: ['📄', '📑', '🧾', '💼'],
    competition: [
        '📊', '🏁', '🏆', noto('1f4c8', '📈'),
        { glyph: '🏆', still: 'https://cdn3.emoji.gg/emojis/182109-pepeperfect.png' },
    ],
    notes: ['📝', '🏷️', '📌', '✏️'],
    lists: ['📋', '🗂️', '📁', noto('2705', '✅')],
} as const;

export type Reaction = keyof typeof reactionPools;
type Selection = Record<Reaction, number>;

const reactions = Object.keys(reactionPools) as Reaction[];
const motionKey = 'lead-radar-pepe-motion';
const selectionKey = 'lead-radar-action-reactions';
const ReactionMotion = createContext<{ playing: boolean; selection: Selection | null; toggle: () => void }>({
    playing: true, selection: null, toggle: () => {},
});

function chooseReactions(previous?: Partial<Selection>): Selection {
    return Object.fromEntries(reactions.map(reaction => {
        const count = reactionPools[reaction].length;
        const last = previous?.[reaction];
        const next = typeof last === 'number' && Number.isInteger(last) && last >= 0 && last < count
            ? (last + 1 + Math.floor(Math.random() * (count - 1))) % count
            : Math.floor(Math.random() * count);
        return [reaction, next];
    })) as Selection;
}

export function ReactionMotionProvider({ children, page }: { children: ReactNode; page: string | null }) {
    const [playing, setPlaying] = useState(true);
    const [selection, setSelection] = useState<Selection | null>(null);
    const lastVisit = useRef<{ page: string; selection: Selection } | undefined>(undefined);

    useEffect(() => {
        try {
            setPlaying(localStorage.getItem(motionKey) !== 'paused');
        } catch {
            // The control still works when browser storage is unavailable.
        }
    }, []);

    useEffect(() => {
        if (page === null || lastVisit.current?.page === page) return;

        let previous = lastVisit.current?.selection;
        try {
            const saved = sessionStorage.getItem(selectionKey);
            if (saved) previous = JSON.parse(saved) ?? previous;
        } catch {
            // Keep the last selection in memory when storage is unavailable.
        }

        const next = chooseReactions(previous);
        lastVisit.current = { page, selection: next };
        setSelection(next);
        try {
            sessionStorage.setItem(selectionKey, JSON.stringify(next));
        } catch {
            // The current tab can still change reactions during navigation.
        }
    }, [page]);

    function toggle() {
        const next = !playing;
        setPlaying(next);
        try {
            localStorage.setItem(motionKey, next ? 'playing' : 'paused');
        } catch {
            // Keep the in-memory choice for this visit.
        }
    }

    return <ReactionMotion.Provider value={{ playing, selection, toggle }}>{children}</ReactionMotion.Provider>;
}

export function ReactionMotionToggle() {
    const { playing, toggle } = useContext(ReactionMotion);

    return (
        <button type="button" className="btn-outline min-h-11 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" onClick={toggle}>
            {playing ? 'Pause animations' : 'Play animations'}
        </button>
    );
}

export function ReactionEmote({ reaction, size = 20, group = 0, animate = false }: {
    reaction: Reaction;
    size?: number;
    group?: number;
    animate?: boolean;
}) {
    const { playing, selection } = useContext(ReactionMotion);
    const [failedSources, setFailedSources] = useState<string[]>([]);
    const pool = reactionPools[reaction];
    const selected: ReactionAsset | null = selection && pool[(selection[reaction] + group) % pool.length];
    const hasAnimation = selected && typeof selected !== 'string' &&
        ('emoteId' in selected || Boolean(selected.animated));
    const isAnimated = playing && (animate || hasAnimation);
    const glyph = typeof selected === 'string' ? selected : selected?.glyph;
    const vector = glyph ? `/reactions/noto/${glyph.codePointAt(0)?.toString(16)}.svg` : undefined;
    let preferred = vector;
    if (selected && typeof selected !== 'string') {
        if ('emoteId' in selected) {
            const resolution = size > 24 ? '3x' : '2x';
            const file = isAnimated ? `${resolution}.gif` : `static/${resolution}.webp`;
            preferred = `https://cdn.betterttv.net/emote/${selected.emoteId}/${file}`;
        } else {
            preferred = (isAnimated ? selected.animated ?? selected.still : selected.still) ?? vector;
        }
    }
    const source = [preferred, vector].find(asset => asset && !failedSources.includes(asset));

    return (
        <span aria-hidden="true" className="inline-grid shrink-0 place-items-center overflow-visible leading-none"
            style={{ width: size, height: size, fontSize: Math.round(size * 0.86) }}>
            {source ? (
                <img src={source} alt="" onError={() => setFailedSources(current => [...current, source])}
                    width={size} height={size} loading="lazy" decoding="async" referrerPolicy="no-referrer"
                    className={`block h-full w-full object-contain ${isAnimated && source === vector ? 'reaction-pop' : ''}`} />
            ) : (
                <span>{glyph}</span>
            )}
        </span>
    );
}
