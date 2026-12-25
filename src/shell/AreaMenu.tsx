import { useEffect, useRef, type RefObject } from 'react';
import { cn, usePanelLocation } from '@pterodactyl/sdk';
import { Navigation, NavigationLink, Slot } from '@pterodactyl/sdk/theme';
import { useSort } from '../board/drag';
import { arranged, useContent } from '../content';
import { soon } from '../ahead';
import { areaItems, byteprint, entryId, own, type Area } from '../menu/entries';
import { NONE, inList, plansOf } from '../menu/plans';
import Icon from './Icon';
import { fitting } from './fitting';
import { arranger, serverPlaces } from './state';
import { t } from '../lang';

export const areaTitle = (kind: 'account' | 'admin') => (kind === 'account' ? t('Account') : t('Administration'));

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

/** On a low screen the open entry can be further down. */
export function useInView(box: RefObject<HTMLElement | null>, pathname: string, ...more: readonly unknown[]): void {
    useEffect(() => {
        const around = box.current?.parentElement;
        if (!around) return;
        const show = () => box.current?.querySelector(':is([data-status=active], [data-inside])')?.scrollIntoView({ block: 'nearest' });
        // What extensions add above arrives a moment later and pushes the open entry down again.
        const seen = new ResizeObserver(show);
        for (const part of [around, ...around.children]) seen.observe(part);
        const end = () => seen.disconnect();
        const late = setTimeout(end, 3000);
        // From the first press, key or turn of the wheel on, the menu stands where the person puts it.
        const hands = ['wheel', 'pointerdown', 'keydown', 'click'];
        for (const one of hands) around.addEventListener(one, end, { once: true, passive: true });
        return () => {
            clearTimeout(late);
            for (const one of hands) around.removeEventListener(one, end);
            end();
        };
    }, [pathname, ...more]);
}

/** The pages of where you are: a server, your account or the admin area. One list; Folded has the same in groups. */
export default function AreaMenu({ area, places, across = false, shape = 'flex flex-col gap-0.5' }: { area: Area; places: boolean; across?: boolean; shape?: string }) {
    const title = area.kind === 'server' ? area.name : areaTitle(area.kind);
    const box = useRef<HTMLElement>(null);
    const edit = arranger.use();
    const mine = useContent().order[area.kind];
    const entries = useEntries(area.kind, areaItems(area));
    // In the studio the owner sees every entry as it is.
    const items = inList(entries, area.kind === 'server' && !edit ? plansOf(area.server) : NONE, !!mine?.length);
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
    useInView(box, pathname, inside, places);
    const fits = fitting(items);
    let group: string | null = null;

    return (
        <nav ref={box} aria-label={title} className={cn(across ? 'flex min-w-0 flex-wrap items-center gap-x-1' : shape, edit && 'roost-sorting')}>
            {!across && <p className='roost-title truncate px-1 text-sm font-bold text-foreground'>{title}</p>}
            {places && <AreaPlaces area={area} at='before' />}
            <Navigation items={list.map((item) => item.from)}>
                {(from, { badge }) => {
                    const id = entryId(from);
                    const item = list.find((one) => one.id === id) ?? { ...from, name: undefined, face: undefined };
                    const starts = !across && item.group !== null && item.group !== group;
                    group = item.group;
                    return (
                        <>
                            {starts && <span className='roost-title block truncate px-3 pt-3 pb-1 text-xs text-muted-foreground'>{t(item.group ?? '')}</span>}
                            <NavigationLink item={from} {...soon} data-entry={id} data-key={`${area.kind}:${id}`} data-inside={inside && byteprint(item) ? '' : undefined} className={across ? 'roost-item shrink-0' : 'roost-item'}>
                                <EntryIcon entry={`${area.kind}:${id}`} icon={item.face ?? fits[id]} />
                                <span className='roost-name min-w-0 flex-1 truncate'>{t(item.name ?? item.label)}</span>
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
