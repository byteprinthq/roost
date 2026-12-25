import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PanelLink, useCurrentServerPermissions, usePanelLocation } from '@pterodactyl/sdk';
import { Navigation, NavigationLink, type ServerLayoutModel } from '@pterodactyl/sdk/theme';
import { soon } from '../ahead';
import { t } from '../lang';
import { installed } from './entries';
import { join, since } from './join';
import { besides, tools } from './tools';
import { useMenu } from './useMenu';

const MET = 'roost.parts';
/**
 * The rare tabs the tools have shown on this server: no mods on a plain server of Terraria, and nobody else knows which kind it is.
 * They come with the name they have there. Kept while the window is open, so that the row is the same on the other pages of the game.
 */
function useMet(tool: string | undefined, place: string, here: boolean): string {
    const key = `${MET}:${place}:${document.documentElement.lang}`;
    const [met, setMet] = useState(() => sessionStorage.getItem(key) ?? '');
    useEffect(() => setMet(sessionStorage.getItem(key) ?? ''), [key]);
    const rare = tool && Object.hasOwn(tools, tool) ? tools[tool]!.parts.flatMap(({ part, rare }) => (rare ? [part] : [])).join() : '';
    useEffect(() => {
        if (!here || !rare) return;
        const look = () => {
            const own = document.querySelector('[data-game-parts]');
            if (!own) return;
            const now = JSON.stringify(Object.fromEntries(rare.split(',').map((part) => [part, own.querySelector(`[id$='-tab-${part}']`)?.textContent?.trim()])));
            sessionStorage.setItem(key, now);
            setMet(now);
        };
        const watch = new MutationObserver(look);
        // The tools ask the server first what it is.
        const later = setTimeout(look, 5000);
        const first = setInterval(() => {
            const own = document.querySelector('[data-game-parts]');
            if (!own) return;
            clearInterval(first);
            watch.observe(own, { childList: true });
            if (rare.split(',').some((part) => own.querySelector(`[id$='-tab-${part}']`))) look();
        }, 250);
        return () => {
            clearTimeout(later);
            clearInterval(first);
            watch.disconnect();
        };
    }, [here, rare, key]);
    return met;
}
/** The tabs of the tools of a game, when the installed version listens to its address. An older one keeps its own row. */
const partsOf = (extension: string | undefined) => {
    const tool = extension && Object.hasOwn(tools, extension) ? tools[extension] : undefined;
    return tool && since(installed().find(({ id }) => id === extension)?.version, tool.since) ? tool.parts : [];
};

/** What stands behind the # now. The panel tells of a change a moment before the browser has the new address: that is read right after. */
function useHash(): string {
    usePanelLocation();
    const [hash, setHash] = useState(location.hash);
    useLayoutEffect(() => {
        let here = true;
        queueMicrotask(() => here && setHash(location.hash));
        return () => void (here = false);
    });
    return hash;
}
/** The router lights a link when its address fits. One that is lit fits by its page alone; another one, on the same page, never does. */
const litBy = (lit: boolean) => ({ activeOptions: lit ? { exact: false, includeSearch: false, includeHash: false } : { exact: true, includeSearch: true, includeHash: true } }) as object;

/** The pages of the game above each of them, in one line. They are links to the pages as they always were. */
export default function Tabs({ model }: { model: ServerLayoutModel }) {
    const menu = useMenu({ ...model, kind: 'server' });
    const row = useRef<HTMLElement>(null);
    const rights = useCurrentServerPermissions();
    const hash = useHash();
    const here = menu?.game?.here ? menu.open?.id : undefined;
    const tabs = menu?.tabs;
    const tool = tabs?.find(({ extensionId }) => partsOf(extensionId).length);
    const met = useMet(tool?.extensionId, location.pathname.split('/')[2] ?? '', !!tool && tool.id === here);
    const steps = useMemo(() => {
        const may = (one: string) => rights.includes('*') || rights.includes(one);
        const parts = partsOf(tool?.extensionId).flatMap((part) => {
            const name = part.rare ? (JSON.parse(met || '{}') as Record<string, string | undefined>)[part.part] : t(part.name);
            return name && (part.needs ?? []).every(may) && (!part.any || part.any.some(may)) ? [{ ...part, name }] : [];
        });
        return join(tabs ?? [], (one) => (one === tool ? parts : []), t('Overview'), besides(tool?.extensionId, parts, tabs ?? [], t));
    }, [tabs, tool, met, rights]);
    // Only the page and its part count: not what else stands in the address, and a part nobody knows is the first one, as in the tools.
    const asked = new URLSearchParams(hash.slice(1)).get('part');
    const parts = steps.flatMap(({ part }) => (part ? [part.part] : []));
    const lit = tool && tool.id === here ? (asked && parts.includes(asked) ? asked : parts[0]) : undefined;
    // On a phone the open one is in view.
    useEffect(() => {
        const [box, one] = [row.current, row.current?.querySelector<HTMLElement>('[data-status=active]')];
        if (!box || !one) return;
        const [a, b] = [box.getBoundingClientRect(), one.getBoundingClientRect()];
        box.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, behavior: 'instant' });
    }, [here, lit]);
    if (!menu?.game || !here) return null;

    return (
        <div className='roost-row page-width' data-joined={lit === undefined ? undefined : ''}>
            <nav ref={row} aria-label={menu.game.name} className='roost-tabs'>
                {steps.map(({ page, name, part, search }, n) =>
                    part ? (
                        // What the page shows without an address has none here either.
                        <PanelLink key={`${page.id}#${part.part}`} destination={{ ...page.from.destination, hash: part.part === parts[0] ? undefined : `part=${part.part}` }} {...soon} {...litBy(part.part === lit)} data-tab={page.id} data-part={part.part} className='roost-tab'>
                            {name}
                        </PanelLink>
                    ) : search ? (
                        <PanelLink key={page.id + n} destination={{ ...page.from.destination, search } as typeof page.from.destination} {...soon} {...litBy(page.id === here)} data-tab={page.id} className='roost-tab'>
                            {name}
                        </PanelLink>
                    ) : (
                        <Navigation key={page.id + n} items={[page.from]}>
                            {(item, { badge }) => (
                                <NavigationLink item={item} {...soon} data-tab={page.id} className='roost-tab'>
                                    {name}
                                    {badge}
                                </NavigationLink>
                            )}
                        </Navigation>
                    ),
                )}
            </nav>
        </div>
    );
}
