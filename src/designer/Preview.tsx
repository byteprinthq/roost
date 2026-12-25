import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Button, Input, usePanelLocation, usePanelNavigate } from '@pterodactyl/sdk';
import { useThemeSettings, type ViewProps } from '@pterodactyl/sdk/theme';
import { getContent, setContent } from '../content';
import { files, readFiles } from '../drawn';
import { showDraft, useLook, type Values } from '../look';
import { placed } from '../placed';
import { goodTarget, markPage, pageOf } from '../rules';
import { areaItems } from '../menu/entries';
import { fitting } from '../shell/fitting';
import { grow, remember, shrink, still } from '../shell/glide';
import { arranger, board, picked } from '../shell/state';
import { SignInScene } from '../views/SignInLayout';
import Handles, { chosenOf } from './Handles';
import { hear, studioKey, tell, type FromPreview, type Key, type Mode, type ToPreview } from './bridge';
import { meantAt, nameOf, partsAt, under } from './parts';
import { moveSpots } from './spots';
import type { Lists } from './work';
import { t } from '../lang';

const say = (message: FromPreview) => tell(window.parent, message);
type Show = Extract<ToPreview, { kind: 'show' }>;

/** Everything a design takes away, as selectors. */
function goneIn(lists: Lists): Set<string> {
    const hidden = lists.rules.filter((rule) => rule.set.hidden && !rule.off).map((rule) => placed(rule.target));
    return new Set([...hidden, ...lists.hidden.map((key) => `[data-key='${key}']`)]);
}
/** What lies beside these parts and around them: all that may have to make room. */
function beside(parts: readonly Element[]): Set<Element> {
    const found = new Set<Element>();
    for (const part of parts.slice(0, 12))
        for (let node: Element | null = part, up = 0; node?.parentElement && node !== document.body && up < 4; node = node.parentElement, up++)
            for (const one of node.parentElement.children) if (one !== node && !(one as HTMLElement).dataset.roostTool) found.add(one);
    return found;
}

/** Lives in the panel inside the studio: shows the draft, and tells the studio what somebody pressed or pulled. */
export default function Preview({ model }: ViewProps<'layout.app'>) {
    const look = useLook();
    const loaded = useThemeSettings<Values>();
    const { pathname } = usePanelLocation();
    const navigate = usePanelNavigate();
    const [mode, setMode] = useState<Mode>('use');
    const [signin, setSignin] = useState(false);
    const [targets, setTargets] = useState<readonly string[]>([]);
    const [over, setOver] = useState<{ name: string; box: DOMRect } | null>(null);
    const scene = useRef<HTMLDivElement>(null);
    const last = useRef<Element | null>(null);
    const { area, links, scheme, setScheme } = model;
    /** Goes up when the studio wants to hear once more what is missing here. */
    const [asked, setAsked] = useState(0);
    const latest = useRef({ loaded, navigate, scheme, setScheme });
    latest.current = { loaded, navigate, scheme, setScheme };

    useEffect(() => {
        let shown: Show | null = null;
        let next: Show | null = null;
        let busy = false;
        const put = (message: Show) => {
            const { loaded, scheme, setScheme } = latest.current;
            flushSync(() => {
                if (JSON.stringify(files.get()) !== JSON.stringify(message.files)) readFiles(message.files);
                showDraft(message.draft, message.saved, loaded);
                if (shown?.lists !== message.lists) setContent(message.lists);
                setMode(message.mode);
                setSignin(message.signin);
                setTargets((old) => (old.join() === message.targets.join() ? old : message.targets));
                if (picked.get() !== message.picked) picked.set(message.picked);
                if (message.scheme !== scheme && setScheme) {
                    // The look of the preview is not the choice of the person: their own stays as it was.
                    const kept = /(?:^|;\s*)pterodactyl_scheme=(\w+)/.exec(document.cookie)?.[1];
                    setScheme(message.scheme);
                    document.cookie = `pterodactyl_scheme=${kept ?? ''}; path=/; max-age=${kept ? 31536000 : 0}; samesite=lax`;
                }
            });
            shown = message;
        };
        const show = async (message: Show) => {
            const before = shown;
            if (!before || message.mode !== before.mode || message.signin !== before.signin) return put(message);
            if (message.leap !== before.leap && !still() && document.startViewTransition) {
                // Another design fades over the one before.
                // The page takes no part in the panel's own fades (theme.css), here it does.
                const { style } = document.documentElement;
                style.viewTransitionName = 'root';
                const fade = document.startViewTransition(() => put(message));
                fade.ready.catch(() => undefined);
                fade.finished.catch(() => undefined).finally(() => style.removeProperty('view-transition-name'));
                return fade.updateCallbackDone;
            }
            // Under the hand of somebody nothing may lag behind.
            if (document.querySelector('.roost-handles[data-pulling]') || (before.draft === message.draft && before.lists === message.lists)) return put(message);
            const [was, is] = [goneIn(before.lists), goneIn(message.lists)];
            const blocks = Object.entries(before.lists.boards).flatMap(([name, list]) => list.filter((one) => !message.lists.boards[name]?.some((other) => other.id === one.id)).map((one) => `[data-board='${name}'] > [data-id='${one.id}']`));
            const leaving = [...[...is].filter((one) => !was.has(one)), ...blocks].flatMap((one) => [...document.querySelectorAll(one)]);
            const back = [...was].filter((one) => !is.has(one));
            const chosen = chosenOf(message.targets);
            const glide = remember([...beside([...leaving, ...chosen]), ...chosen]);
            await shrink(leaving);
            put(message);
            glide();
            grow(back.flatMap((one) => [...document.querySelectorAll(one)]));
        };
        /** One after the other; of those that come in the meantime only the newest counts. */
        const run = async () => {
            if (busy) return;
            busy = true;
            while (next) {
                const message: Show = next;
                next = null;
                await show(message);
            }
            busy = false;
        };
        const stop = hear<ToPreview>((message, from) => {
            if (from !== window.parent) return;
            if (message.kind === 'go') {
                const { navigate } = latest.current;
                void navigate({ to: message.to } as Parameters<typeof navigate>[0]);
                setAsked((old) => old + 1);
                return;
            }
            next = message;
            void run();
        });
        const on = () => say({ kind: 'on', board: board.get(), picked: picked.get() });
        const stops = [stop, board.watch(on), picked.watch(on)];
        say({ kind: 'ready' });
        on();
        return () => stops.forEach((one) => one());
    }, []);

    const items = area.kind === 'dashboard' ? null : areaItems(area);
    useEffect(() => {
        const entries = (list: readonly { id: string; label: string; icon: string | null }[]) => {
            const fits = fitting(list);
            return list.map(({ id, label }) => ({ id, label, icon: fits[id] }));
        };
        const path = signin ? '/auth/login' : pathname;
        markPage(path);
        last.current = null;
        say({ kind: 'page', path, page: pageOf(path), menus: { main: entries(links), area: items && { area: area.kind, items: entries(items) } } });
    }, [pathname, signin, items?.length]);

    // Tells which changes find no part here, as soon as the page stands still.
    useEffect(() => {
        const page = pageOf(signin ? '/auth/login' : pathname);
        let [count, still, told] = [-1, 0, ''];
        const look = setInterval(() => {
            const now = document.querySelectorAll('*').length;
            still = now === count ? still + 1 : 0;
            count = now;
            if (still < 3 || document.querySelector('[aria-busy="true"]')) return;
            const { rules, words } = getContent();
            const missing = [...rules, ...words].filter((one) => (one.page ?? page) === page && !document.querySelector(placed(one.target))).map((one) => one.target);
            const text = JSON.stringify(missing);
            if (text !== told) say({ kind: 'seen', page, phone: innerWidth < 1024, missing });
            told = text;
        }, 400);
        return () => clearInterval(look);
    }, [pathname, signin, asked]);

    // Lends the pages what they need to be arranged with the mouse or a finger.
    useEffect(() => {
        if (mode !== 'arrange') return;
        arranger.set({ blocks: true, setBoard: (name, blocks) => say({ kind: 'board', name, blocks }), setOrder: (area, ids) => say({ kind: 'order', area, ids }) });
        return () => arranger.set(null);
    }, [mode]);
    useEffect(() => {
        if (signin && mode === 'arrange' && scene.current) return moveSpots(scene.current, (piece, spot) => say({ kind: 'spot', piece, spot }));
    }, [signin, mode]);

    // While editing, a press picks a part. With Alt it does what it does for everybody, and the other way round.
    const key = targets.join('|');
    useEffect(() => {
        const picks = (event: MouseEvent) => mode !== 'arrange' && (mode === 'edit') !== event.altKey;
        const root = () => (signin && scene.current ? scene.current : document.body);
        const act = (event: MouseEvent) => {
            if (!picks(event) || !(event.target instanceof Element)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.type !== 'click' || event.target.closest('[data-roost-tool]')) return;
            // The end of a pull is no press.
            const pulled = Number(document.querySelector<HTMLElement>('.roost-handles')?.dataset.pulled ?? 0);
            if (Date.now() - pulled < 300) return;
            const from = under(event);
            if (!from) return;
            const meant = meantAt(from);
            // After a reload of a list the part is another element, but still the chosen one.
            const chosen = chosenOf(targets)[0] === meant && last.current ? meant : last.current;
            const { parts, at } = partsAt(from, root(), event.shiftKey ? null : chosen);
            if (!event.shiftKey) last.current = chosen === meant ? (from.closest('svg') ?? from) : meant;
            if (parts.length) say({ kind: 'parts', parts, at, more: event.shiftKey });
            setOver(null);
        };
        const move = (event: PointerEvent) => {
            if (event.buttons || !picks(event) || event.pointerType === 'touch') return setOver(null);
            const from = under(event);
            if (!from || from.closest('[data-roost-tool]')) return setOver(null);
            const meant = meantAt(from);
            // Over the chosen part: what a second press goes into.
            const el = meant === last.current ? (from.closest('svg') ?? from) : meant;
            if (el === document.body || el === document.documentElement || el === last.current) return setOver(null);
            setOver({ name: nameOf(el), box: el.getBoundingClientRect() });
        };
        const away = () => setOver(null);
        const press = (event: KeyboardEvent) => {
            const what = studioKey(event, mode === 'edit' && targets.length > 0);
            if (!what || (mode === 'use' && (what === 'close' || what === 'before'))) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (what !== 'before' || !event.repeat) say({ kind: 'key', key: what, far: event.shiftKey });
        };
        const release = (event: KeyboardEvent) => event.key.toLowerCase() === 'b' && say({ kind: 'key', key: 'after' satisfies Key, far: false });
        const presses = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'dragstart'] as const;
        presses.forEach((name) => addEventListener(name, act as EventListener, true));
        addEventListener('pointermove', move, true);
        addEventListener('scroll', away, true);
        addEventListener('keydown', press, true);
        addEventListener('keyup', release, true);
        document.documentElement.addEventListener('pointerleave', away);
        return () => {
            presses.forEach((name) => removeEventListener(name, act as EventListener, true));
            removeEventListener('pointermove', move, true);
            removeEventListener('scroll', away, true);
            removeEventListener('keydown', press, true);
            removeEventListener('keyup', release, true);
            document.documentElement.removeEventListener('pointerleave', away);
            setOver(null);
        };
    }, [mode, key, signin]);

    const good = targets.filter(goodTarget);
    const room = over && innerHeight - over.box.bottom > 28;
    return createPortal(
        <>
            {signin && (
                <div ref={scene} className={`fixed inset-0 z-45 flex flex-col overflow-auto bg-background ${mode === 'arrange' ? 'roost-spots' : ''}`}>
                    <SignInScene brand={model.brand}>
                        <div className='roost-box space-y-5 p-6'>
                            <h1 className='text-xl font-bold'>{look.signinHello || t('Sign in')}</h1>
                            <Input placeholder={t('Username or email')} readOnly />
                            <Input placeholder={t('Password')} readOnly />
                            <Button size='xlarge'>{look.signinButton || t('Sign in')}</Button>
                        </div>
                    </SignInScene>
                </div>
            )}
            {signin && <style>{'html{overflow:hidden}'}</style>}
            {/* Phones and tablets have no room for a scrollbar. */}
            {!window.name.endsWith('computer') && <style>{'*{scrollbar-width:none}'}</style>}
            {mode === 'edit' && <style>{`html{cursor:default;user-select:none}${good.length ? `:is(${good.join()}){touch-action:none;cursor:move}` : ''}`}</style>}
            {mode !== 'arrange' && <Handles targets={targets} edit={mode === 'edit'} pull={(id, x, y, size) => say({ kind: 'pull', id, x, y, ...size })} />}
            {over && (
                <div data-roost-tool className='roost-over' style={{ left: over.box.left, top: over.box.top, width: over.box.width, height: over.box.height }} aria-hidden>
                    {/* In it when there is room, else below it: never over a bar above. */}
                    <span className={over.box.height > 64 ? 'top-1.5 start-1.5' : room ? 'start-0 top-full mt-1' : 'start-0 bottom-full mb-1'}>{over.name}</span>
                </div>
            )}
        </>,
        document.body
    );
}
