import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Button, Input, cn, http } from '@pterodactyl/sdk';
import { limits, own, start, type Block, type Boards } from '../board/blocks';
import { settings, type Values } from '../look';
import { mix, type Scheme } from '../palette';
import type { Scene } from '../world/draw';
import { guess } from '../world/pick';
import { Choices, Heading } from './Controls';
import { valuesOf } from './Colors';
import { designs, groups, type Design } from './designs';
import Mini, { views, type Sample, type ViewName } from './Mini';
import { defaults, type Work } from './work';
import { t } from '../lang';

const palettes = new Map(designs.map((design) => [design.id, mix(design.recipe)]));
/** What the owner wrote or chose for the community itself stays when a design changes. */
const kept = ['signinTitle', 'signinText', 'signinHello', 'signinButton', 'footer', 'logoHeight', 'windows', 'shortcuts'];
const base = Object.fromEntries(Object.entries(defaults).filter(([key]) => !kept.includes(key) && settings[key].tab !== 'World colours'));
const full = new Map(designs.map((design) => [design.id, { ...base, ...valuesOf(palettes.get(design.id)!), ...design.settings } as Values]));

/** Clocks and numbers a design brought are not the owner's, unless somebody changed them. */
const brought = new Set(designs.flatMap(({ boards }) => [...boards.home, ...boards.server]).map(sign));
function sign({ id, kind, shows, title, text, url, icon, picture, zone }: Block): string {
    return [id, kind, shows, title, text, url, icon, picture, zone].map((value) => value || '').join();
}
const isOwn = (block: Block) => own.includes(block.kind) && !brought.has(sign(block));

/** The blocks of a design, with the pictures, texts and buttons of the owner where they were: above or below the rest. */
function withOwn(design: Design, now: Boards): Boards {
    const merge = (name: 'home' | 'server'): readonly Block[] => {
        const first = now[name].findIndex((block) => !isOwn(block));
        const before = now[name].slice(0, Math.max(0, first)).filter(isOwn);
        const after = now[name].slice(Math.max(0, first)).filter(isOwn);
        if (!before.length && !after.length) return design.boards[name];
        const ids = new Set([...before, ...after].map(({ id }) => id));
        const theirs = (design.boards[name].length ? design.boards[name] : start[name]).filter(({ id }) => !ids.has(id));
        // Never more than a page can hold, and what the owner made goes last.
        const room = limits.blocks - ids.size;
        return [...before, ...theirs.slice(0, Math.max(room, 1)), ...after].slice(0, limits.blocks);
    };
    return { ...now, home: merge('home'), server: merge('server') };
}

interface Found {
    readonly eggs: readonly { readonly name: string; readonly count: number; readonly scene: Scene | null }[];
    readonly servers: readonly Sample[];
}
/** The games on this panel, most servers first. Read once, for administrators only; without an answer the list simply starts with the groups. */
let asked: Promise<Found> | null = null;
const look = () =>
    (asked ??= http.get('/api/admin/servers', { params: { include: 'egg', per_page: 100 } }).then(({ data }) => {
        const eggs = new Map<string, number>();
        const servers: Sample[] = [];
        for (const { attributes } of data.data as { attributes: { name: string; uuid: string; relationships?: { egg?: { attributes?: { name?: string } } } } }[]) {
            const egg = attributes.relationships?.egg?.attributes?.name ?? '';
            if (egg) eggs.set(egg, (eggs.get(egg) ?? 0) + 1);
            const scene = guess([egg, attributes.name]);
            if (scene && servers.length < 14) servers.push({ name: attributes.name, scene });
        }
        return { eggs: [...eggs].map(([name, count]) => ({ name, count, scene: guess([name]) })).sort((a, b) => b.count - a.count), servers };
    }));

/** Stand-ins, for a panel that has only a few servers. */
const others: readonly Sample[] = [
    { name: 'Survival', scene: 'blocks' }, { name: 'North side', scene: 'city' }, { name: 'Longhouse', scene: 'fjord' }, { name: 'Wipe day', scene: 'wastes' }, { name: 'Voice', scene: 'signal' }, { name: 'Bay', scene: 'isle' }, { name: 'Night shift', scene: 'works' },
];
/** The first server in the picture is one the design is made for. */
function samples(design: Design, servers: readonly Sample[]): readonly Sample[] {
    const mine = servers.find((one) => design.fits.includes(one.scene)) ?? { name: design.kind.split(/ (?:and|at) |, /)[0], scene: design.scene };
    const list = [...servers, ...others.filter((one) => !servers.some((other) => other.name === one.name))];
    return [mine, ...list.filter((one) => one !== mine)].slice(0, 14);
}

/** Draws a picture when somebody scrolls to it, not two dozen at once. */
function Seen({ children }: { children: ReactNode }) {
    const box = useRef<HTMLSpanElement>(null);
    const [seen, setSeen] = useState(false);
    useEffect(() => {
        const watch = new IntersectionObserver((entries) => entries.some((one) => one.isIntersecting) && setSeen(true), { rootMargin: '300px' });
        if (box.current) watch.observe(box.current);
        return () => watch.disconnect();
    }, []);
    return (
        <span ref={box} aria-hidden className='@container block aspect-[16/10] overflow-hidden bg-background text-start'>
            <span className='block size-full' style={{ '--u': 'calc(100cqw / 90)' } as CSSProperties}>
                {seen && children}
            </span>
        </span>
    );
}


/** Whole designs to start from. One press shows it on the real panel, one step takes it back. */
export default function Designs({ values, open, lists, scheme, undo, canUndo }: { values: Values; scheme: Scheme } & Pick<Work, 'open' | 'lists' | 'undo' | 'canUndo'>) {
    const [view, setView] = useState<ViewName>('home');
    const [words, setWords] = useState('');
    const [found, setFound] = useState<Found>({ eggs: [], servers: [] });
    const [tried, setTried] = useState<string | null>(null);
    useEffect(() => {
        let here = true;
        look().then(
            (next) => here && setFound(next),
            () => (asked = null)
        );
        return () => void (here = false);
    }, []);

    const chosen = designs.find((design) => Object.entries(full.get(design.id)!).every(([key, value]) => values[key] === value))?.id;
    const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = designs.filter((design) => {
        const text = `${design.name} ${design.kind} ${design.line} ${design.words} ${groups[design.group]} ${t(design.kind)} ${t(design.line)} ${t(groups[design.group])}`.toLowerCase();
        return wanted.every((word) => text.includes(word)) || (wanted.length > 0 && design.fits[0] === guess([words]));
    });
    /** The best ones for what runs here, with the games they are for. */
    const fitting = useMemo(() => {
        const taken = new Set<Scene>();
        return designs
            .map((design) => {
                const eggs = found.eggs.filter(({ scene }) => scene && design.fits.includes(scene));
                return { design, eggs, score: eggs.reduce((sum, { scene, count }) => sum + count / (1 + 2 * design.fits.indexOf(scene!)), 0) };
            })
            .filter(({ score }) => score > 0)
            .sort((a, b) => b.score - a.score)
            // One for each game first, before a second one for the same.
            .filter(({ design }) => !taken.has(design.fits[0]) && taken.add(design.fits[0]))
            .slice(0, 4);
    }, [found]);

    const icons = Object.keys(lists.icons).length;
    const blocks = Object.values(lists.boards).flat().filter(isOwn).length;
    const pictures = Object.keys(settings).filter((key) => settings[key].type === 'image' && values[key]).length;
    const stays = [
        lists.alerts.length && t('{{count}} alerts', { count: lists.alerts.length }, '{{count}} alert'), lists.links.length && t('{{count}} links', { count: lists.links.length }, '{{count}} link'), icons && t('{{count}} icons of yours', { count: icons }, '{{count}} icon of yours'), lists.worlds.length && t('{{count}} rules for worlds', { count: lists.worlds.length }, '{{count}} rule for worlds'), lists.rules.length && t('{{count}} changed parts', { count: lists.rules.length }, '{{count}} changed part'),
        blocks && t('{{count}} blocks of yours', { count: blocks }, '{{count}} block of yours'), pictures && t('{{count}} pictures', { count: pictures }, '{{count}} picture'),
        ['signinTitle', 'signinText', 'signinHello', 'signinButton', 'footer'].some((key) => values[key]) ? t('Your words') : '',
    ].filter(Boolean);

    const card = (design: Design, why?: string) => {
        const on = chosen === design.id;
        return (
            <li key={design.id}>
                <button
                    type='button'
                    aria-pressed={on}
                    onClick={() => {
                        const boards = withOwn(design, lists.boards);
                        // Its colours may be there already while the pages are arranged another way.
                        if (on && JSON.stringify(boards) === JSON.stringify(lists.boards)) return;
                        open(full.get(design.id)!, { ...lists, boards });
                        setTried(design.id);
                    }}
                    className={cn('roost-design roost-press block w-full cursor-pointer overflow-hidden rounded-xl border-2 text-start transition-[border-color,scale]', on ? 'border-ring' : 'border-border hover:border-muted-foreground')}
                >
                    <Seen>
                        <Mini look={full.get(design.id)!} colors={palettes.get(design.id)![scheme]} boards={design.boards} servers={samples(design, found.servers)} view={view} brand={String(values.signinTitle || design.name)} />
                    </Seen>
                    <span className='block px-3.5 py-2.5'>
                        <span className='flex items-baseline justify-between gap-3'>
                            <span className='font-bold'>{design.name}</span>
                            <span className='truncate text-xs text-accent'>{t(design.kind)}</span>
                        </span>
                        <span className='mt-0.5 block text-xs text-muted-foreground'>{why ?? t(design.line)}</span>
                    </span>
                </button>
            </li>
        );
    };
    const first = wanted.length ? [] : fitting;
    const rest = matches.filter((design) => !first.some((one) => one.design === design));

    return (
        <div className='roost-designs space-y-4'>
            <div className='relative'>
                <Search className='pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' aria-hidden />
                <Input type='search' aria-label={t('Search designs')} placeholder={t('A game or a mood')} value={words} maxLength={60} onChange={(event) => setWords(event.currentTarget.value)} className='ps-9' />
            </div>
            <Choices label={t('Show')} value={view} options={views} onChange={(next) => setView(next as ViewName)} />
            <div className='roost-stays rounded-lg border border-border bg-background px-3.5 py-3 text-xs' role='status'>
                {tried && tried === chosen ? (
                    <div className='mb-2 flex items-center justify-between gap-3'>
                        <p className='text-sm font-bold'>{t('You are trying')}{' '}{designs.find((design) => design.id === tried)?.name}</p>
                        <Button size='small' color='grey' className='shrink-0 whitespace-nowrap' disabled={!canUndo} onClick={() => (undo(), setTried(null))}>
                            {t('Go back')}
                        </Button>
                    </div>
                ) : (
                    <p className='mb-1.5'>{t('Press one to try it on the panel beside this. Nobody else sees it until you save.')}</p>
                )}
                <p className='text-muted-foreground'>
                    <span className='font-medium text-foreground'>{t('Stays:')}</span>{' '}
                    {stays.length ? `${stays.join(', ')}.` : t('Your logo, words, alerts, links and pictures, as soon as you have some.')}
                </p>
                <p className='mt-1 text-muted-foreground'>
                    <span className='font-medium text-foreground'>{t('Changes:')}</span>{' '}
                    {t('Colours, menu, tiles, order of the pages, background and sign-in.')}
                </p>
            </div>
            {first.length > 0 && (
                <section className='space-y-3'>
                    <Heading>{t('Fits your servers')}</Heading>
                    <ul className='space-y-3'>
                        {first.map(({ design, eggs }) =>
                            card(
                                design,
                                t('For {{list}}', { list: eggs
                                    .slice(0, 3)
                                    .map(({ name }) => name)
                                    .join(', ') })
                            )
                        )}
                    </ul>
                </section>
            )}
            {(Object.keys(groups) as Design['group'][]).map((group) => {
                const list = rest.filter((design) => design.group === group);
                return list.length > 0 ? (
                    <section key={group} className='space-y-3'>
                        <Heading>{t(groups[group])}</Heading>
                        <ul className='space-y-3'>{list.map((design) => card(design))}</ul>
                    </section>
                ) : null;
            })}
            {matches.length === 0 && <p className='py-6 text-center text-sm text-muted-foreground'>{t('No design for “{{words}}”. Try the kind of game, for example survival or racing.', { words: words.trim() })}</p>}
        </div>
    );
}
