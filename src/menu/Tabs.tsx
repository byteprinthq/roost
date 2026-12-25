import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanelLink, usePanelLocation, useServerPermission } from '@pterodactyl/sdk';
import { Navigation, NavigationLink, type ServerLayoutModel } from '@pterodactyl/sdk/theme';
import { soon } from '../ahead';
import { t } from '../lang';
import { installed } from './entries';
import { join, since } from './join';
import { tools } from './tools';
import { useMenu } from './useMenu';

const NONE: readonly string[] = [];
function Allowed({ needs = NONE, any = NONE, children }: { needs?: readonly string[]; any?: readonly string[]; children: ReactNode }) {
    const all = useServerPermission([...needs]);
    const one = [useServerPermission(any[0] ?? []), useServerPermission(any[1] ?? any[0] ?? []), useServerPermission(any[2] ?? any[0] ?? [])];
    return all && one.some(Boolean) ? children : null;
}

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

/** The pages of the game above each of them, in one line. They are links to the pages as they always were. */
export default function Tabs({ model }: { model: ServerLayoutModel }) {
    const menu = useMenu({ ...model, kind: 'server' });
    const row = useRef<HTMLElement>(null);
    // The panel's location also tells when only the part behind the # changes.
    usePanelLocation();
    const { hash } = location;
    const here = menu?.game?.here ? menu.open?.id : undefined;
    const tabs = menu?.tabs;
    const tool = tabs?.find(({ extensionId }) => partsOf(extensionId).length);
    const met = useMet(tool?.extensionId, location.pathname.split('/')[2] ?? '', !!tool && tool.id === here);
    const steps = useMemo(() => join(tabs ?? [], (one) => partsOf(one.extensionId).flatMap((part) => {
        const name = part.rare ? (JSON.parse(met || '{}') as Record<string, string | undefined>)[part.part] : t(part.name);
        return name ? [{ ...part, name }] : [];
    }), t('Overview')), [tabs, met]);
    // On a phone the open one is in view.
    useEffect(() => {
        const [box, one] = [row.current, row.current?.querySelector<HTMLElement>('[data-status=active]')];
        if (!box || !one) return;
        const [a, b] = [box.getBoundingClientRect(), one.getBoundingClientRect()];
        box.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, behavior: 'instant' });
    }, [here, hash]);
    if (!menu?.game || !here) return null;

    return (
        <div className='roost-row page-width' data-joined={steps.some(({ page, part }) => part && page.id === here) ? '' : undefined}>
            <nav ref={row} aria-label={menu.game.name} className='roost-tabs'>
                {steps.map(({ page, name, part }, n) =>
                    part ? (
                        <Allowed key={`${page.id}#${part.part}`} needs={part.needs} any={part.any}>
                            {/* What the page shows without an address has none here either. */}
                            <PanelLink destination={{ ...page.from.destination, hash: steps.find((one) => one.page === page && one.part)?.part === part ? undefined : `part=${part.part}` }} {...soon} {...({ activeOptions: { exact: true, includeHash: true } } as object)} data-tab={page.id} data-part={part.part} className='roost-tab'>
                                {name}
                            </PanelLink>
                        </Allowed>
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
