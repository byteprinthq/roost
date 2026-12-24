import { useEffect, useRef } from 'react';
import { cn, resolvePanelDestination, usePanelLocation } from '@pterodactyl/sdk';
import { Navigation, NavigationLink, Slot, type AppArea, type NavItem } from '@pterodactyl/sdk/theme';
import { useSort } from '../board/drag';
import { arranged, useContent } from '../content';
import Icon from './Icon';
import { fitting } from './fitting';
import { arranger, serverPlaces } from './state';
import { t } from '../lang';

export type Area = Exclude<AppArea, { kind: 'dashboard' }>;
export const areaTitles = { account: t('Account'), admin: t('Administration') };
type Entry = NavItem & { readonly from: NavItem };
export const areaItems = (area: Area): readonly Entry[] =>
    (area.kind === 'server' && area.adminLink ? [...area.nav.items, area.adminLink] : area.kind === 'admin' ? gathered(area.nav.items) : area.nav.items).map((from) => ({ ...from, id: entryId(from), from }));
/** Two extensions can both call their page "main". Their address tells them apart, and stays the same when another one is installed. The panel itself still needs its own name for the page. */
const entryId = (item: NavItem) =>
    (item.extensionId && resolvePanelDestination(item.destination).pathname.replace(/^\/(?:server\/[^/]+|panel|account)\//, '').replace(/[^\w./-]/g, '').slice(0, 80)) || item.id;

/** What the panel itself has in its admin area. */
const own = ['index', 'activity', 'settings', 'users', 'locations', 'nodes', 'servers', 'databases', 'mounts', 'eggs', 'tags', 'api'];
export const byteprint = (item: NavItem) => resolvePanelDestination(item.destination).pathname === '/panel/byteprint';
/** Byteprint has extensions, themes and the pages they bring in one place. Without it they stay in the menu. */
function gathered(items: readonly NavItem[]): readonly NavItem[] {
    return items.some(byteprint) ? items.filter((item) => own.includes(entryId(item)) || byteprint(item)) : items;
}

/** Entries of a menu as the owner wants them: in their order, without the ones left out. */
export function useEntries<T extends { readonly id: string }>(area: string, items: readonly T[]): T[] {
    const { order, hidden } = useContent();
    return arranged(items, order[area]).filter((item) => !hidden.includes(`${area}:${item.id}`));
}

/** Extensions add to these places. They are drawn once: in the menu, or in the bar above when the menu has no room. */
export function AreaPlaces({ area, at }: { area: Area; at: 'before' | 'after' }) {
    if (area.kind === 'server') return <span ref={serverPlaces[at].set} className='roost-host contents' />;
    if (area.kind === 'account') return <Slot name={`account.navigation.${at}`} />;
    return <Slot name={`panel.navigation.${at}`} />;
}

export function EntryIcon({ entry, icon }: { entry: string; icon: string | null }) {
    const { icons } = useContent();
    return <Icon name={icons[entry] ?? icon} />;
}

/** The pages of where you are: a server, your account or the admin area. */
export default function AreaMenu({ area, places, across = false, shape = 'flex flex-col gap-0.5' }: { area: Area; places: boolean; across?: boolean; shape?: string }) {
    const title = area.kind === 'server' ? area.name : areaTitles[area.kind];
    const box = useRef<HTMLElement>(null);
    const items = useEntries(area.kind, areaItems(area));
    const edit = arranger.use();
    const order = useSort(
        box,
        items.map((item) => item.id),
        ':scope > .roost-item[data-entry]',
        edit && ((ids) => edit.setOrder(area.kind, ids))
    );
    const list = arranged(items, order);
    // A page of an extension is part of Byteprint, so its entry is the open one.
    const { pathname } = usePanelLocation();
    const inside = area.kind === 'admin' && list.some(byteprint) && !own.includes(pathname.split('/')[2] ?? 'index');
    // On a low screen the open entry can be further down.
    useEffect(() => {
        const around = box.current?.parentElement;
        if (!around) return;
        const show = () => box.current?.querySelector(':is([data-status=active], [data-inside])')?.scrollIntoView({ block: 'nearest' });
        // What extensions add above arrives a moment later and pushes the open entry down again.
        const seen = new ResizeObserver(show);
        for (const part of [around, ...around.children]) seen.observe(part);
        const end = () => seen.disconnect();
        const late = setTimeout(end, 3000);
        around.addEventListener('wheel', end, { once: true, passive: true });
        around.addEventListener('pointerdown', end, { once: true });
        return () => {
            clearTimeout(late);
            around.removeEventListener('wheel', end);
            around.removeEventListener('pointerdown', end);
            end();
        };
    }, [pathname, inside, places]);
    const fits = fitting(items);
    let group: string | null = null;

    return (
        <nav ref={box} aria-label={title} className={cn(across ? 'flex min-w-0 flex-wrap items-center gap-x-1' : shape, edit && 'roost-sorting')}>
            {!across && <p className='roost-title truncate px-1 text-sm font-bold text-foreground'>{title}</p>}
            {places && <AreaPlaces area={area} at='before' />}
            <Navigation items={list.map((item) => item.from)}>
                {(item, { badge }) => {
                    const starts = !across && item.group !== null && item.group !== group;
                    group = item.group;
                    const id = entryId(item);
                    return (
                        <>
                            {starts && <span className='roost-title block truncate px-3 pt-3 pb-1 text-xs text-muted-foreground'>{t(item.group ?? '')}</span>}
                            <NavigationLink item={item} data-entry={id} data-key={`${area.kind}:${id}`} data-inside={inside && byteprint(item) ? '' : undefined} className={across ? 'roost-item shrink-0' : 'roost-item'}>
                                <EntryIcon entry={`${area.kind}:${id}`} icon={fits[id]} />
                                <span className='roost-name min-w-0 flex-1 truncate'>{t(item.label)}</span>
                                {badge}
                            </NavigationLink>
                        </>
                    );
                }}
            </Navigation>
            {places && <AreaPlaces area={area} at='after' />}
        </nav>
    );
}
