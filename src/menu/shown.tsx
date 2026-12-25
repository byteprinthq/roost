import { useEffect, useLayoutEffect } from 'react';
import { Navigation, type NavItem, type ServerLayoutModel } from '@pterodactyl/sdk/theme';
import { shared } from '../shell/shared';
import { entryId } from './entries';
import { NONE, plansOf, type Plans } from './plans';

/**
 * Which pages of this server really show themselves. An extension decides that in the browser, for example by the game, and only the
 * panel's own <Navigation> knows the answer. So it is asked once for all of them, and the menu, the tabs and the search read it here.
 */
export const shown = shared<{ readonly server: string; readonly ids: ReadonlySet<string> }>({ server: '', ids: new Set() });

const KEY = 'roost:shown';
type Kept = Record<string, readonly string[]>;
const read = (): Kept => {
    try {
        return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Kept;
    } catch {
        return {};
    }
};
const live = new Set<string>();
/** What was there the last time, until the extensions have answered: so the menu does not grow while the page loads. */
let before: readonly string[] = [];
let now = '';
let waits = false;
function tell(): void {
    if (waits) return;
    waits = true;
    queueMicrotask(() => {
        waits = false;
        const ids = new Set([...live, ...before]);
        const old = shown.get();
        if (old.server === now && old.ids.size === ids.size && [...ids].every((id) => old.ids.has(id))) return;
        shown.set({ server: now, ids });
    });
}

function Here({ id }: { id: string }) {
    useLayoutEffect(() => {
        live.add(id);
        tell();
        return () => {
            live.delete(id);
            tell();
        };
    }, [id]);
    return null;
}

/** What the owner said in Plans about the open server, for the search. */
export const said = shared<Plans>(NONE);

/** Draws nothing. */
export function Ask({ server, about, items }: { server: string; about: ServerLayoutModel['server']; items: readonly NavItem[] }) {
    useLayoutEffect(() => {
        said.set(plansOf(about));
        return () => said.set(NONE);
    }, [about]);
    useLayoutEffect(() => {
        now = server;
        before = read()[server] ?? [];
        tell();
    }, [server]);
    useEffect(() => {
        const settled = setTimeout(() => {
            before = [];
            tell();
            try {
                const { [server]: _, ...rest } = read();
                localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([[server, [...live]], ...Object.entries(rest)].slice(0, 30))));
            } catch {
                // Without storage the menu fills while the page loads.
            }
        }, 5000);
        return () => clearTimeout(settled);
    }, [server]);
    return <Navigation items={items}>{(item) => <Here id={entryId(item)} />}</Navigation>;
}
