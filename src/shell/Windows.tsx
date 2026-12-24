import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { cn } from '@pterodactyl/sdk';
import { View, type ServerLayoutModel } from '@pterodactyl/sdk/theme';
import { POPUP, closeWindow, openWindow, windows, type WindowKind } from './state';
import { t } from '../lang';

/** What a window can hold, the page it belongs to, and the right somebody needs for it. */
export const kinds: Record<WindowKind, { title: string; path: string; view: ReactNode; size: [number, number] }> = {
    console: { title: t('Console'), path: '', view: <View name='server.terminal' />, size: [620, 400] },
    numbers: { title: t('Numbers'), path: '', view: <View name='server.stats' />, size: [420, 300] },
    files: { title: t('Files'), path: 'files', view: <View name='server.files.manager' />, size: [640, 460] },
    databases: { title: t('Databases'), path: 'databases', view: <View name='server.databases' />, size: [560, 380] },
    backups: { title: t('Backups'), path: 'backups', view: <View name='server.backups' />, size: [600, 400] },
    schedules: { title: t('Schedules'), path: 'schedules', view: <View name='server.schedules' />, size: [560, 380] },
    people: { title: t('People'), path: 'users', view: <View name='server.subusers' />, size: [520, 360] },
    startup: { title: t('Startup'), path: 'startup', view: <View name='server.startup.variables' />, size: [600, 440] },
};

/** Only what this person sees in the menu of the server can be a window. */
export const kindsFor = ({ nav }: ServerLayoutModel): WindowKind[] => {
    const pages = new Set(nav.items.map((item) => (item.id === 'index' ? '' : item.id)));
    return (Object.keys(kinds) as WindowKind[]).filter((kind) => pages.has(kinds[kind].path));
};

interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}
const MIN = { w: 300, h: 180 };
const between = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));
/** Always inside the browser window, so its bar can be reached. */
const inside = ({ x, y, w, h }: Box): Box => {
    const width = between(w, MIN.w, innerWidth - 16);
    const height = between(h, MIN.h, innerHeight - 16);
    return { w: width, h: height, x: between(x, 8, innerWidth - width - 8), y: between(y, 8, innerHeight - height - 8) };
};

function remembered(kind: WindowKind, place: number): Box {
    const [w, h] = kinds[kind].size;
    const start = { x: innerWidth - w - 24 - place * 28, y: innerHeight - h - 24 - place * 28, w, h };
    try {
        const kept = JSON.parse(localStorage.getItem(`roost:window:${kind}`) ?? 'null') as Box | null;
        return inside(kept && [kept.x, kept.y, kept.w, kept.h].every(Number.isFinite) ? kept : start);
    } catch {
        return inside(start);
    }
}

function Window({ kind, place, server }: { kind: WindowKind; place: number; server: ServerLayoutModel }) {
    const { title, path, view } = kinds[kind];
    const [box, setBox] = useState(() => remembered(kind, place));
    const from = useRef<{ x: number; y: number; box: Box; sizing: boolean } | null>(null);

    useEffect(() => {
        const fit = () => setBox(inside);
        addEventListener('resize', fit);
        return () => removeEventListener('resize', fit);
    }, []);

    const grab = (sizing: boolean) => ({
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            from.current = { x: event.clientX, y: event.clientY, box, sizing };
        },
        onPointerMove: (event: PointerEvent<HTMLElement>) => {
            const start = from.current;
            if (!start) return;
            const [dx, dy] = [event.clientX - start.x, event.clientY - start.y];
            setBox(inside(start.sizing ? { ...start.box, w: Math.min(start.box.w + dx, innerWidth - start.box.x - 8), h: Math.min(start.box.h + dy, innerHeight - start.box.y - 8) } : { ...start.box, x: start.box.x + dx, y: start.box.y + dy }));
        },
        onLostPointerCapture: () => {
            from.current = null;
            try {
                localStorage.setItem(`roost:window:${kind}`, JSON.stringify(box));
            } catch {
                // It opens at its usual place next time.
            }
        },
    });
    /** The same moves for people without a mouse. */
    const nudge = (event: KeyboardEvent) => {
        const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
        if (!step || event.target !== event.currentTarget) return;
        event.preventDefault();
        setBox(inside(event.shiftKey ? { ...box, w: box.w + step[0], h: box.h + step[1] } : { ...box, x: box.x + step[0], y: box.y + step[1] }));
    };
    const outside = () => {
        const url = `/server/${encodeURIComponent(server.identifier)}${path && `/${path}`}`;
        if (window.open(url, `${POPUP}-${server.identifier}-${kind}`, `popup,width=${Math.max(box.w, 520)},height=${Math.max(box.h, 420)}`)) closeWindow(kind);
    };

    return (
        <section
            aria-label={`${title}, ${server.name}`}
            onPointerDownCapture={() => windows.get().at(-1) !== kind && openWindow(kind)}
            className='roost-box roost-enter fixed flex flex-col overflow-hidden shadow-xl'
            style={{ left: box.x, top: box.y, width: box.w, height: box.h, zIndex: 30 + place }}
        >
            <header
                {...grab(false)}
                tabIndex={0}
                aria-label={t('{{name}}. Arrow keys move it, with Shift they change its size.', { name: title })}
                onKeyDown={nudge}
                className='flex shrink-0 cursor-move touch-none items-center gap-1 border-b border-border bg-popover py-1 ps-3 pe-1 text-sm select-none'
            >
                <span className='min-w-0 flex-1 truncate font-medium'>{title}</span>
                <button type='button' aria-label={t('Open as a window of the browser')} title={t('Own window')} onClick={outside} className={button}>
                    <ExternalLink className='size-4' aria-hidden />
                </button>
                <button type='button' aria-label={t('Close {{name}}', { name: title })} title={t('Close')} onClick={() => closeWindow(kind)} className={button}>
                    <X className='size-4' aria-hidden />
                </button>
            </header>
            <div className={cn('roost-window-body min-h-0 flex-1 overflow-auto', kind === 'console' ? 'flex *:flex-1' : 'p-3')}>{view}</div>
            <div {...grab(true)} aria-hidden className='absolute right-0 bottom-0 size-4 cursor-nwse-resize touch-none' />
        </section>
    );
}

const button = 'roost-press flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-[color,scale] hover:text-foreground';

export default function Windows({ server }: { server: ServerLayoutModel }) {
    const open = windows.use();
    const allowed = kindsFor(server);
    // The order on the page stays, so a window that comes to the front keeps its content.
    return allowed.filter((kind) => open.includes(kind)).map((kind) => <Window key={kind} kind={kind} place={open.indexOf(kind)} server={server} />);
}
