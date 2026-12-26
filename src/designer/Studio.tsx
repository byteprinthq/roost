import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Bell, FileDown, Gamepad2, Globe, Hand, Image, LayoutDashboard, LayoutTemplate, LogIn, Monitor, MonitorSmartphone, Moon, MousePointerClick, Move, Palette, PanelLeft, Plus, Redo2, RotateCw, ScanSearch, Smartphone, SquareSplitHorizontal, Sun, Tablet, Type as Letters, Undo2, Wrench, X } from 'lucide-react';
import { Button, cn, http, resolvePanelDestination, toast, usePanelNavigate } from '@pterodactyl/sdk';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { useContent } from '../content';
import { PREVIEW, getSaved, restoreDraft, settings, useDraft, useLook, type Values } from '../look';
import { files } from '../drawn';
import { placed } from '../placed';
import { pageOf, type Rule } from '../rules';
import { byteprint } from '../menu/entries';
import { board, picked } from '../shell/state';
import { useWide } from '../shell/useMedia';
import Arrange from './Arrange';
import Colors from './Colors';
import { Control, Heading } from './Controls';
import Designs from './DesignPicker';
import { AlertsEditor, EntriesEditor, LinksEditor, unfinished } from './Lists';
import PartEditor from './PartEditor';
import Servers from './Servers';
import Type from './Fonts';
import Versions, { keepVersion } from './Versions';
import { aimAt, aimMore, removed, rulesOf, setOn, stays, without, type Aim } from './aim';
import { itemOf, lostOf, placeOn, seenAs, type Lost, type Seen } from './lost';
import Worlds from './Worlds';
import { hear, studioKey, tell, type FromPreview, type Key, type Menus, type Mode } from './bridge';
import { defaults, download, readDesign, restoreLists, useWork } from './work';
import { t } from '../lang';
import { marks } from '../mark';

const sections = [
    { id: 'part', label: t('Parts'), icon: ScanSearch },
    { id: 'designs', label: t('Designs'), icon: LayoutTemplate },
    { id: 'arrange', label: t('Add'), icon: Plus },
    { id: 'colors', label: t('Colours'), icon: Palette },
    { id: 'Type', label: t('Type'), icon: Letters },
    { id: 'Menu', label: t('Menu'), icon: PanelLeft },
    { id: 'Servers', label: t('Servers'), icon: Gamepad2 },
    { id: 'Worlds', label: t('Worlds'), icon: Globe },
    { id: 'Layout', label: t('Layout'), icon: LayoutDashboard },
    { id: 'Background', label: t('Backdrop'), icon: Image },
    { id: 'Sign-in', label: t('Sign-in'), icon: LogIn },
    { id: 'alerts', label: t('Alerts'), icon: Bell },
    { id: 'Tools', label: t('Tools'), icon: Wrench },
] as const;
type Section = (typeof sections)[number]['id'];

const onPage = marks('data-roost-studio', 'body');

/** The screens to look at. Computer takes the height there is; the others are real devices. */
const screens = {
    computer: { label: t('Computer'), icon: Monitor, size: [1440, 0] },
    tablet: { label: t('Tablet'), icon: Tablet, size: [820, 1180] },
    phone: { label: t('Phone'), icon: Smartphone, size: [390, 844] },
} as const;
type Screen = keyof typeof screens;
const modes = { edit: [t('Edit'), MousePointerClick, t('Press a part to change it')], arrange: [t('Arrange'), Move, t('Move blocks, menu entries and the sign-in form')], use: [t('Use'), Hand, t('Walk through the panel as always')] } as const;

const serverPages = { '': t('Console'), files: t('Files'), databases: t('Databases'), schedules: t('Schedules'), users: t('Users'), backups: t('Backups'), network: t('Network'), startup: t('Startup'), settings: t('Settings'), activity: t('Activity') };

const icon = 'roost-press flex size-9 max-sm:size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-[color,scale] hover:text-foreground disabled:cursor-default disabled:opacity-40 aria-pressed:text-accent';

/** The panel itself, in a screen of the size it is for. */
function Frame({ screen, room, at, keep, whole }: { screen: Screen; /** The whole device. In a small window its upper part, large enough to read. */ whole: boolean; room: { width: number; height: number }; at: string; keep: (screen: Screen, frame: HTMLIFrameElement | null) => void }) {
    const [w, tall] = screens[screen].size;
    const h = whole ? tall : 0;
    const scale = Math.min(1, room.width / w, h ? room.height / h : 1);
    const height = h || Math.round(room.height / scale);
    const src = useRef(at);

    return (
        <div className='shrink-0 overflow-hidden rounded-xl border border-border bg-background' style={{ width: w * scale + 2, height: height * scale + 2 }}>
            <iframe
                ref={(frame) => keep(screen, frame)}
                name={`${PREVIEW}-${screen}`}
                title={t('The panel, {{screen}}', { screen: t(screens[screen].label) })}
                src={src.current}
                className='origin-top-left rtl:origin-top-right border-0'
                style={{ width: w, height, scale: String(scale) } as CSSProperties}
            />
        </div>
    );
}

const nothing: Values = {};
/** That the changes of an older Roost were looked through once, on this device. */
const LOOKED = 'roost:looked';
const near = (value: number) => Math.max(-1200, Math.min(1200, Math.round(value)));
const address = (path: string) => `${path === '/auth/login' ? '/' : path}?roost-preview=1`;

/** Loupe: the real panel in the middle, everything about its design beside it. Only the preview shows what is not saved. */
export default function Studio({ model }: ViewProps<'layout.app'>) {
    const look = useLook(true);
    const draft = useDraft();
    const wide = useWide();
    const work = useWork(useContent());
    const navigate = usePanelNavigate();
    const [section, setSection] = useState<Section>('designs');
    const [mode, setMode] = useState<Mode>('edit');
    const [show, setShow] = useState<Screen | 'both'>(wide ? 'computer' : 'phone');
    const [scheme, setScheme] = useState<'dark' | 'light'>(model.scheme);
    const [signin, setSignin] = useState(false);
    const [aim, setAim] = useState<Aim | null>(null);
    const [{ path, page, menus }, setPlace] = useState<{ path: string; page: string; menus: Menus }>({ path: '/', page: 'home', menus: { main: [], area: null } });
    const [servers, setServers] = useState<{ id: string; name: string }[]>([]);
    const [saving, setSaving] = useState(false);
    const [room, setRoom] = useState({ width: 0, height: 0 });
    const chosen = picked.use();
    const stage = useRef<HTMLDivElement>(null);
    const frames = useRef(new Map<Screen, HTMLIFrameElement>());
    const file = useRef<HTMLInputElement>(null);
    const wait = unfinished(work.lists);
    /** While somebody holds the key to compare: the panel as it is for everybody. */
    const [before, setBefore] = useState(false);
    const own = files.use();
    const targets = aim && !before ? rulesOf(aim).map((one) => one.target) : [];
    /** What the preview did not find, and whether every page was looked at since. */
    const [seen, setSeen] = useState<Seen>({});
    const [whole, setWhole] = useState(false);
    /** The pages still to look at, and what stood there before. */
    const [walk, setWalk] = useState<{ to: readonly string[]; all: number; back: string; show: Screen | 'both' } | null>(null);
    /** The change that goes to the next part somebody presses. */
    const [placing, setPlacing] = useState<Lost | null>(null);
    const pull = useRef<{ id: number; rules: readonly Rule[] } | null>(null);

    useEffect(() => {
        restoreDraft();
        restoreLists();
        const { style } = document.body;
        style.overflow = 'hidden';
        http.get('/api/client').then(
            ({ data }) => setServers((data.data as { attributes: { identifier: string; name: string } }[]).map(({ attributes }) => ({ id: attributes.identifier, name: attributes.name }))),
            () => undefined
        );
        return () => {
            style.overflow = '';
            board.set(null);
            picked.set(null);
        };
    }, []);
    useEffect(() => {
        const watch = new ResizeObserver(([{ contentRect }]) => setRoom({ width: Math.floor(contentRect.width), height: Math.floor(contentRect.height) }));
        if (stage.current) watch.observe(stage.current);
        return () => watch.disconnect();
    }, []);
    useEffect(() => {
        if (!work.dirty) return;
        const ask = (event: BeforeUnloadEvent) => event.preventDefault();
        addEventListener('beforeunload', ask);
        return () => removeEventListener('beforeunload', ask);
    }, [work.dirty]);

    const each = (act: (frame: Window) => void) => frames.current.forEach((frame) => frame.contentWindow && act(frame.contentWindow));
    const state = { kind: 'show', draft: before ? nothing : draft, saved: getSaved(), lists: before ? work.kept : work.lists, files: own, mode, signin, targets, leap: work.leap, picked: chosen, scheme } as const;
    const save = async () => {
        if (!work.dirty || saving || wait) return;
        setSaving(true);
        const wrong = await work.save();
        // Every save stays for a while, so that there is a way back.
        if (!wrong) await keepVersion(null, look, work.lists);
        setSaving(false);
        if (wrong) toast.error(wrong);
        else toast.success(t('Saved. Everybody sees it from their next page on.'));
    };
    const admin = model.area.kind === 'admin' ? model.area.nav.items : [];
    const close = () => void navigate(admin.find(byteprint)?.destination ?? { to: '/panel' });
    const remove = () => {
        if (!aim || stays(aim)) return;
        work.edit(removed(work.lists, aim), `remove:${Date.now()}`);
        setAim(null);
    };
    /** Moves the chosen parts, `from` is where they were. */
    const shift = (from: readonly Rule[], x: number, y: number) =>
        aim ? setOn(from, rulesOf(aim), (set) => ({ ...set, moveX: near(Number(set.moveX ?? 0) + x), moveY: near(Number(set.moveY ?? 0) + y) })) : [];
    const press = (key: Key, far: boolean) => {
        const step = far ? 10 : 1;
        const side = document.documentElement.dir === 'rtl' ? -step : step;
        const way = { left: [-side, 0], right: [side, 0], up: [0, -step], down: [0, step] }[key as 'left'] as [number, number] | undefined;
        if (key === 'before' || key === 'after') return setBefore(key === 'before');
        if (key === 'remove') return remove();
        if (way) return aim && work.edit({ rules: shift(work.lists.rules, ...way) }, 'pull:keys');
        if (key === 'undo') work.undo();
        else if (key === 'redo') work.redo();
        else if (key === 'save') void save();
        else if (key === 'close') setAim(null);
    };
    const go = (to: string) => {
        setAim(null);
        setSignin(to === '/auth/login');
        if (to !== '/auth/login') each((frame) => tell(frame, { kind: 'go', to }));
    };

    // The preview hears of every change with the next picture on the screen.
    const latest = useRef({ state, work, aim, page, press, path, shift, mode, placing });
    latest.current = { state, work, aim, page, press, path, shift, mode, placing };
    useEffect(() => {
        const next = requestAnimationFrame(() => each((frame) => tell(frame, latest.current.state)));
        return () => cancelAnimationFrame(next);
    }, [draft, work.lists, mode, signin, targets.join(), chosen, scheme, saving, before, own]);
    useEffect(() => {
        const key = (event: KeyboardEvent) => {
            const { aim, mode } = latest.current;
            const what = studioKey(event, aim !== null && mode === 'edit');
            if (!what) return;
            event.preventDefault();
            if (what !== 'before' || !event.repeat) latest.current.press(what, event.shiftKey);
        };
        const release = (event: KeyboardEvent) => event.key.toLowerCase() === 'b' && setBefore(false);
        const leave = () => setBefore(false);
        const stop = hear<FromPreview>((message, from) => {
            if (![...frames.current.values()].some((frame) => frame.contentWindow === from)) return;
            const { state, work, aim, page, press, shift, placing } = latest.current;
            const { lists, edit, change } = work;
            switch (message.kind) {
                case 'ready':
                    return tell(from as Window, state);
                case 'page':
                    if (message.path !== latest.current.path) setAim(null);
                    // The other screen follows.
                    if (message.path !== latest.current.path && message.path !== '/auth/login') each((frame) => frame !== from && tell(frame, { kind: 'go', to: message.path }));
                    return setPlace(message);
                case 'seen':
                    return setSeen((old) => ({ ...old, [seenAs(message.page, message.phone)]: message.missing }));
                case 'parts':
                    if (!message.parts.length) return;
                    setSection('part');
                    if (placing) {
                        edit(placeOn(lists, placing, message.parts[message.at], page), `place:${Date.now()}`);
                        setPlacing(null);
                        return setAim(aimAt(message.parts, message.at, page));
                    }
                    return setAim(message.more && aim ? aimMore(aim, message.parts[message.at], page) : aimAt(message.parts, message.at, page, aim));
                case 'pull': {
                    if (!aim || stays(aim)) return;
                    if (pull.current?.id !== message.id) pull.current = { id: message.id, rules: lists.rules };
                    const { id, rules } = pull.current;
                    const { x, y, width, height } = message;
                    if (width === undefined && height === undefined) return edit({ rules: shift(rules, x, y) }, `pull:${id}`);
                    const size = (set: Rule['set'], name: 'width' | 'height', value: number | undefined) => (value === undefined ? {} : { [name]: Math.max(8, Math.min(name === 'width' ? 1920 : 1200, Math.round((value * 100) / Number(set.scale ?? 100)))) });
                    return edit({ rules: setOn(rules, rulesOf(aim), (set) => ({ ...(width === undefined ? set : without(set, 'share')), ...size(set, 'width', width), ...size(set, 'height', height) })) }, `pull:${id}`);
                }
                case 'on':
                    if (board.get() !== message.board) board.set(message.board);
                    if (picked.get() !== message.picked) picked.set(message.picked);
                    return;
                case 'board':
                    return edit({ boards: { ...lists.boards, [message.name]: message.blocks } });
                case 'order':
                    return edit({ order: { ...lists.order, [message.area]: message.ids } });
                case 'spot':
                    return change({ [message.piece === 'form' ? 'signinForm' : 'signinWords']: message.spot });
                case 'key':
                    return press(message.key, message.far);
            }
        });
        addEventListener('keydown', key);
        addEventListener('keyup', release);
        addEventListener('blur', leave);
        return () => {
            stop();
            removeEventListener('keyup', release);
            removeEventListener('blur', leave);
            removeEventListener('keydown', key);
        };
    }, []);

    const choose = (id: Section) => {
        setSection(id);
        if (id !== 'part') setAim(null);
        // The page for signing in shows with its own part, and stays when somebody opened it from the list of pages.
        if (id === 'Sign-in' || section === 'Sign-in') setSignin(id === 'Sign-in');
        setMode(id === 'arrange' || id === 'Menu' || id === 'Sign-in' ? 'arrange' : 'edit');
    };
    const open = async (found: File) => {
        const design = await readDesign(found);
        if (typeof design === 'string') {
            toast.error(design);
            return;
        }
        work.open(design.values, design.lists);
        toast.success(t('Here it is. Save it when you like it.'));
    };
    /** From the list of changes back to the part, as far as its page is open. */
    const revisit = (rule: Rule) => {
        setMode('edit');
        setAim({ parts: [{ name: rule.name || rule.target, targets: [{ target: placed(rule.target), label: t('This part'), count: 1 }], now: {}, everywhere: rule.page === null, says: null, icon: null, entry: null, gone: null, stays: false }], at: 0, target: 0, where: rule.where, state: rule.state, scheme: rule.scheme, page: rule.page, more: [] });
        if (rule.scheme !== 'both') setScheme(rule.scheme);
        if (rule.where === 'phone' && show === 'computer') setShow('phone');
        if (rule.where === 'computer' && (show === 'phone' || show === 'tablet')) setShow('computer');
    };

    const names = section === 'Type' || section === 'Servers' ? [] : Object.keys(settings).filter((name) => settings[name].tab === section);
    const current = /^\/server\/([^/]+)/.exec(path)?.[1];
    const server = servers.find((one) => one.id === current) ?? servers[0];
    const pages: [string, [string, string][]][] = [
        [t('Panel'), [['/', t('Servers')], ['/account', t('Account')], ['/auth/login', t('Sign-in page')]]],
        ...(server ? [[server.name, Object.entries(serverPages).map(([to, label]) => [`/server/${server.id}${to && `/${to}`}`, label])] as [string, [string, string][]]] : []),
        [t('Administration'), admin.map((item) => [resolvePanelDestination(item.destination).pathname, item.label] as [string, string]).filter(([to]) => to !== '/panel/roost')],
    ];
    const known = pages.some(([, list]) => list.some(([to]) => to === path));
    const title = pages.flatMap(([, list]) => list).find(([to]) => to === path)?.[1] ?? t('This page');
    const lost = lostOf(work.lists, seen, whole);
    /** Every page Loupe can open itself, on a computer and a phone, to see whether each change has its part. */
    const check = () => {
        const of = new Set([...work.lists.rules, ...work.lists.words].map((one) => one.page));
        const to = [...new Map(pages.flatMap(([, list]) => list).map(([to]) => [pageOf(to), to])).entries()].filter(([page]) => of.has(null) || of.has(page)).map(([, to]) => to);
        if (!to.length) return;
        setSeen({});
        setWhole(false);
        setPlacing(null);
        setWalk({ to, all: to.length, back: path, show });
        setShow('both');
        go(to[0]);
    };
    const settle = () => {
        if (!walk) return;
        setWalk(null);
        setShow(walk.show);
        go(walk.back);
    };
    useEffect(() => {
        if (!walk) return;
        const page = pageOf(walk.to[0]);
        const next = () => {
            const to = walk.to.slice(1);
            if (to.length) {
                setWalk({ ...walk, to });
                return go(to[0]);
            }
            setWhole(true);
            settle();
            localStorage.setItem(LOOKED, '1');
            const left = lostOf(work.lists, seen, true).length;
            if (left) toast.warning(t('{{count}} changes have no part. They stand first under Parts.', { count: left }, 'One change has no part. It stands first under Parts.'));
            else toast.success(t('Every change found its part.'));
        };
        // A page that does not answer holds up nobody.
        const wait = setTimeout(next, seen[seenAs(page, false)] && seen[seenAs(page, true)] ? 0 : 20_000);
        return () => clearTimeout(wait);
    }, [walk, seen]);
    const older = work.kept.rules.some((rule) => placed(rule.target) !== rule.target);
    useEffect(() => {
        if (older && !localStorage.getItem(LOOKED)) toast.info(t('Some changes come from an older Roost. Under Parts you can check that each one found its part.'));
    }, [older]);
    const place = (one: Lost | null) => {
        setPlacing(one);
        setMode('edit');
        const to = one && pages.flatMap(([, list]) => list).find(([to]) => pageOf(to) === itemOf(one).page)?.[0];
        if (to && to !== path) go(to);
    };
    const openBlock = (id: string) => {
        choose('arrange');
        picked.set(id);
    };
    const shown: Screen[] = show === 'both' ? ['computer', 'phone'] : [show];
    // Beside each other, the phone keeps its share and the computer gets the rest.
    const phone = show === 'both' ? Math.min((room.height * 390) / 844, room.width * 0.3) : 0;
    const keep = (screen: Screen, frame: HTMLIFrameElement | null) => void (frame ? frames.current.set(screen, frame) : frames.current.delete(screen));

    const Look = scheme === 'dark' ? Sun : Moon;
    return createPortal(
        <section ref={onPage} aria-label={t('Loupe')} className='roost roost-studio fixed inset-0 z-45 flex flex-col bg-background text-foreground'>
            <header className='flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-border bg-sidebar px-2 py-1.5'>
                <button type='button' aria-label={t('Close Loupe')} title={t('Close')} onClick={close} className={icon}>
                    <X className='size-5' aria-hidden />
                </button>
                <h1 className='font-bold max-sm:sr-only'>{t('Loupe')}</h1>
                <select aria-label={t('Page in the preview')} value={path} onChange={(event) => go(event.currentTarget.value)} className='roost-select ms-1 w-44 max-sm:w-32'>
                    {!known && <option value={path}>{path}</option>}
                    {pages.map(([label, list]) => (
                        <optgroup key={label} label={label}>
                            {list.map(([to, title]) => (
                                <option key={to} value={to}>
                                    {title}
                                </option>
                            ))}
                        </optgroup>
                    ))}
                </select>
                <div role='group' aria-label={t('Screen')} className='flex'>
                    {Object.entries(screens).map(([id, { label, icon: Icon }]) => (
                        <button key={id} type='button' aria-label={label} title={label} aria-pressed={show === id} onClick={() => setShow(id as Screen)} className={icon}>
                            <Icon className='size-5' aria-hidden />
                        </button>
                    ))}
                    {wide && (
                        <button type='button' aria-label={t('Computer and phone')} title={t('Computer and phone')} aria-pressed={show === 'both'} onClick={() => setShow('both')} className={icon}>
                            <MonitorSmartphone className='size-5' aria-hidden />
                        </button>
                    )}
                </div>
                <button type='button' aria-label={scheme === 'dark' ? t('Light look') : t('Dark look')} title={scheme === 'dark' ? t('Light look') : t('Dark look')} onClick={() => setScheme(scheme === 'dark' ? 'light' : 'dark')} className={icon}>
                    <Look className='size-5' aria-hidden />
                </button>
                <button
                    type='button'
                    aria-label={t('Load the preview again')}
                    title={t('Load again')}
                    onClick={() =>
                        frames.current.forEach((frame) => {
                            frame.src = address(path);
                        })
                    }
                    className={cn(icon, 'max-lg:hidden')}
                >
                    <RotateCw className='size-4.5' aria-hidden />
                </button>
                <div role='group' aria-label={t('What a press does')} className='flex lg:mx-auto'>
                    {(Object.keys(modes) as Mode[]).map((id) => {
                        const [label, Icon, title] = modes[id];
                        return (
                            <button key={id} type='button' title={title} aria-pressed={mode === id} onClick={() => setMode(id)} className={cn('roost-press flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border-2 px-3 max-sm:px-2 text-sm transition-[border-color,color,scale]', mode === id ? 'border-ring text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
                                <Icon className='size-4' aria-hidden /> <span className='max-lg:sr-only'>{label}</span>
                            </button>
                        );
                    })}
                </div>
                <div className='ms-auto flex items-center gap-1 lg:ms-0'>
                    <button
                        type='button'
                        aria-label={t('Hold to see the panel as it is for everybody')}
                        title={t('Hold to compare with what is saved (B)')}
                        aria-pressed={before}
                        disabled={!work.dirty}
                        onPointerDown={() => setBefore(true)}
                        onPointerUp={() => setBefore(false)}
                        onPointerLeave={() => setBefore(false)}
                        onKeyDown={(event) => event.key === ' ' && setBefore(true)}
                        onKeyUp={() => setBefore(false)}
                        className={icon}
                    >
                        <SquareSplitHorizontal className='size-5' aria-hidden />
                    </button>
                    <button type='button' aria-label={t('Undo')} title={t('Undo (Ctrl Z)')} disabled={!work.canUndo} onClick={work.undo} className={icon}>
                        <Undo2 className='size-5' aria-hidden />
                    </button>
                    <button type='button' aria-label={t('Redo')} title={t('Redo (Ctrl Shift Z)')} disabled={!work.canRedo} onClick={work.redo} className={icon}>
                        <Redo2 className='size-5' aria-hidden />
                    </button>
                    <Button size='small' color='grey' disabled={!work.dirty || saving} onClick={work.drop}>
                        {t('Discard')}
                    </Button>
                    <Button size='small' disabled={!work.dirty || saving || wait !== null} isLoading={saving} onClick={() => void save()}>
                        <span className='lg:hidden'>{t('Save')}</span>
                        <span className='max-lg:hidden'>{t('Save for everybody')}</span>
                    </Button>
                </div>
            </header>
            <div className='flex min-h-0 flex-1 max-lg:flex-col'>
                <nav aria-label={t('Parts of the design')} className='roost-studio-nav flex shrink-0 gap-1 border-border bg-sidebar p-1.5 max-lg:overflow-x-auto max-lg:border-y lg:w-20 lg:flex-col lg:overflow-y-auto lg:border-e'>
                    {sections.map(({ id, label, icon: Icon }) => (
                        <button key={id} type='button' aria-pressed={section === id} onClick={() => choose(id)} className={cn('roost-press flex min-w-16 shrink-0 cursor-pointer flex-col items-center gap-1 rounded-lg py-2 text-[0.6875rem] transition-[color,background-color,scale]', section === id ? 'bg-popover font-medium text-foreground [&_svg]:text-accent' : 'text-muted-foreground hover:text-foreground')}>
                            <Icon className='size-5' aria-hidden />
                            {label}
                        </button>
                    ))}
                </nav>
                <div className='flex min-h-0 shrink-0 flex-col border-border bg-card max-lg:h-[42dvh] lg:w-84 lg:border-e'>
                    <div key={section} className='roost-enter min-h-0 flex-1 space-y-4 overflow-y-auto p-4'>
                        {section === 'part' && <PartEditor aim={aim} setAim={setAim} page={page} look={look} scheme={scheme} menus={menus} go={revisit} remove={remove} openBlock={openBlock} lost={lost} check={check} walk={walk && { left: walk.to.length, all: walk.all, stop: settle }} placing={placing} place={place} {...work} />}
                        {section === 'designs' && (
                            <>
                                <Versions {...work} values={look} />
                                <Designs {...work} values={look} scheme={scheme} />
                            </>
                        )}
                        {section === 'arrange' && <Arrange {...work} go={go} title={title} />}
                        {section === 'Type' && <Type {...work} values={look} />}
                        {section === 'Servers' && <Servers {...work} values={look} />}
                        {section === 'colors' && <Colors values={look} change={work.change} scheme={scheme} setScheme={setScheme} />}
                        {section === 'Worlds' && <Worlds {...work} values={look} />}
                        {section === 'alerts' && (
                            <>
                                <Heading>{t('Alerts')}</Heading>
                                <AlertsEditor {...work} />
                                <Heading>{t('Links')}</Heading>
                                <LinksEditor {...work} />
                            </>
                        )}
                        {section === 'Sign-in' && <p className='text-xs text-muted-foreground'>{t('Pull the form or the words to another place on the page.')}</p>}
                        {names.map((name) => (
                            <Control key={name} name={name} values={look} change={work.change} />
                        ))}
                        {section === 'Menu' && <EntriesEditor {...work} menus={menus} />}
                        {section === 'Tools' && (
                            <>
                                <Heading>{t('The whole design')}</Heading>
                                <div className='flex flex-wrap gap-2'>
                                    <Button size='small' color='grey' onClick={() => download(look, work.lists)}>
                                        <FileDown className='size-4' aria-hidden />{' '}{t('Save as a file')}
                                    </Button>
                                    <input
                                        ref={file}
                                        type='file'
                                        accept='application/json,.json'
                                        className='hidden'
                                        onChange={(event) => {
                                            const found = event.currentTarget.files?.[0];
                                            event.currentTarget.value = '';
                                            if (found) void open(found);
                                        }}
                                    />
                                    <Button size='small' color='grey' onClick={() => file.current?.click()}>
                                        {t('Open a file')}
                                    </Button>
                                    <Button size='small' color='grey' onClick={() => work.open(defaults, { ...work.lists, rules: [], words: [], boards: { home: [], server: [] }, order: {}, hidden: [], icons: {} })}>
                                        {t('Back to the start')}
                                    </Button>
                                </div>
                                <p className='text-xs text-muted-foreground'>{t('A file holds everything but the pictures. Back to the start keeps pictures, alerts, links, folders and rules for worlds.')}</p>
                            </>
                        )}
                    </div>
                    <p role='status' className='border-t border-border px-4 py-2 text-xs text-muted-foreground'>
                        {wait ?? (work.dirty ? t('Only the preview shows these changes.') : t('Everything is saved.'))}
                    </p>
                </div>
                <div className='min-h-0 min-w-0 flex-1 p-3 max-lg:-order-1 max-lg:p-2'>
                    <div ref={stage} className='flex size-full items-center justify-center gap-3 overflow-hidden'>
                        {room.width > 0 &&
                            shown.map((screen) => (
                                <Frame key={screen} screen={screen} whole={wide} at={address(path)} keep={keep} room={show !== 'both' ? { width: room.width - 2, height: room.height - 2 } : { width: Math.floor(screen === 'phone' ? phone : room.width - phone - 16), height: room.height - 2 }} />
                            ))}
                    </div>
                </div>
            </div>
        </section>,
        document.body
    );
}
