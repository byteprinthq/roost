import { fileOf } from './chunk';
import { installed } from './menu/entries';

/**
 * Loads the code of an extension's page while the pointer is still on its link. The panel only begins with it after the press, and
 * then shows its spinner for a third of a second at least, however fast the file is there. Nothing is asked of the server's data.
 */
const roots = { server: '/server/[^/]+', account: '/account', admin: '/panel', dashboard: '' } as const;
let ways: { readonly way: RegExp; readonly entry: string; readonly screen: string }[] | null = null;
const found = () =>
    (ways ??= installed().flatMap(({ entry, screens }) =>
        entry ? (screens ?? []).filter((one) => !one.parent && Object.hasOwn(roots, one.area)).map(({ id, area, path }) => ({ entry, screen: id, way: new RegExp(`^${roots[area]}/${path.split('/').map((part) => (part.startsWith('$') ? '[^/]+' : part.replace(/[^\w-]/g, '\\$&'))).join('/')}/?$`) })) : []
    ));

const texts = new Map<string, Promise<string>>();
const done = new Set<string>();
export function ahead(pathname: string): void {
    const page = found().find(({ way }) => way.test(pathname));
    if (!page || done.has(page.entry + page.screen)) return;
    done.add(page.entry + page.screen);
    const { entry, screen } = page;
    // The browser has this file already, so asking for it again costs no way to the server.
    if (!texts.has(entry)) texts.set(entry, fetch(entry, { cache: 'force-cache' }).then((answer) => (answer.ok ? answer.text() : '')));
    void texts.get(entry)!
        .then((code) => {
            const file = fileOf(code, screen);
            return file && import(/* @vite-ignore */ new URL(file, new URL(entry, location.origin)).href);
        })
        // The panel loads it again on the press and says what is wrong.
        .catch(() => done.delete(entry + screen));
}

const near = (event: Event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link instanceof HTMLAnchorElement && link.origin === location.origin) ahead(link.pathname);
};
/** Every link of the panel, wherever it stands. */
export function watchLinks(): void {
    for (const kind of ['pointerover', 'focusin', 'touchstart']) document.addEventListener(kind, near, { passive: true, capture: true });
}

/**
 * For the links of Roost. The panel loads its own pages ahead too, but waits 800 ms with it; this is still long enough that a hand passing over the
 * menu asks for nothing. And no fade by the browser: it holds the whole panel for half a second and loses what is pressed meanwhile. See `Fade`.
 */
export const soon = { preloadDelay: 90, viewTransition: false } as object;
