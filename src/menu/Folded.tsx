import { Fragment, useEffect, useRef, useState, type SyntheticEvent, type TouchEvent } from 'react';
import { ChevronDown, ExternalLink, Star, StarOff } from 'lucide-react';
import { ContextDropdownMenu, DropdownMenuItem, cn, usePanelLocation } from '@pterodactyl/sdk';
import { Navigation, NavigationLink } from '@pterodactyl/sdk/theme';
import { soon } from '../ahead';
import { t } from '../lang';
import { AreaPlaces, areaTitle, useInView } from '../shell/AreaMenu';
import Icon from '../shell/Icon';
import { byteprint, own, pathOf, type Area } from './entries';
import { GAME } from './places';
import { ROW, useFolds, useRow, useStars } from './used';
import type { Menu } from './useMenu';

type One = Menu['all'][number];

/** How many keys the menu shows, so that they can become a little smaller on a low screen. */
export function useRows({ area, folds, open, game, top }: Menu, narrow: boolean): number {
    const [left] = useFolds();
    const [stars] = useStars();
    const [row] = useRow();
    const last = area !== 'server' || row.length < 2 ? 0 : narrow ? Math.min(3, row.length) : 1;
    return top.length + (game ? 1 : 0) + stars.filter((id) => id.startsWith(`${area}:`)).length + last + folds.reduce((sum, { id, items }) => sum + 1 + (left.includes(id) || items.some((one) => one.id === open?.id) ? items.length : 0), 0);
}

/** How long a finger stays for a long press, as the panel's menus have it. */
const LONG = 500;

/** The menu in groups: what one likes and used last on top, the pages of the game behind one entry, the rest folded. */
export default function Folded({ area, menu, places, across = false, shape }: { area: Extract<Area, { kind: 'server' | 'admin' }>; menu: Menu; places: boolean; across?: boolean; shape: string }) {
    const kind = menu.area;
    const box = useRef<HTMLElement>(null);
    const { pathname } = usePanelLocation();
    const [stars, setStars] = useStars();
    const [left, setLeft] = useFolds();
    const [row] = useRow();
    const [shut, setShut] = useState<string | null>(null);
    const [pressed, setPressed] = useState<One | null>(null);
    const { open, game, top, folds } = menu;
    // A page of an extension is part of Byteprint, so its entry is the open one.
    const inside = kind === 'admin' && !open && !own.includes(pathname.split('/')[2] ?? 'index');
    const key = (id: string) => `${kind}:${id}`;
    const liked = stars.flatMap((id) => menu.all.find((one) => key(one.id) === id) ?? []);
    const here = folds.find(({ items }) => items.some((one) => one.id === open?.id))?.id ?? null;
    const isOpen = (id: string) => (id === here ? shut !== id : left.includes(id));
    useInView(box, pathname, inside, places);

    useEffect(() => setShut(null), [open?.id]);
    const last = kind === 'server' ? row.filter((id) => !stars.includes(id)).flatMap((id) => menu.all.find((one) => key(one.id) === id) ?? []).slice(0, ROW) : [];

    const press = (id: string) => {
        if (id === here) setShut(shut === id ? null : id);
        // On top there is one open group at a time: its entries are a second line.
        else setLeft(left.includes(id) ? left.filter((one) => one !== id) : across ? [id] : [...left, id]);
        if (across && here && id !== here) setShut(left.includes(id) ? null : here);
    };
    const star = (one: One) => setStars(stars.includes(key(one.id)) ? stars.filter((id) => id !== key(one.id)) : [...stars, key(one.id)].slice(0, 12));

    const link = (one: One, more?: { name?: string; icon?: string; id?: string; lit?: boolean; small?: boolean }) => (
        <Navigation items={[one.from]}>
            {(item, { badge }) => {
                const [id, name] = [more?.id ?? one.id, more?.name ?? one.name];
                return (
                    <NavigationLink
                        item={item}
                        {...soon}
                        {...(more?.small ? { 'aria-label': name, title: name, 'data-last': one.id } : { 'data-entry': id, 'data-key': key(id) })}
                        data-inside={more?.lit ? '' : undefined}
                        className={cn('roost-item', across && 'shrink-0')}
                    >
                        <Icon name={more?.icon ?? one.face} />
                        {!more?.small && <span className='roost-name min-w-0 flex-1 truncate'>{name}</span>}
                        {!more?.small && !more?.id && badge}
                    </NavigationLink>
                );
            }}
        </Navigation>
    );
    const listed = (list: readonly One[]) => list.map((one) => <Fragment key={one.id}>{link(one, { lit: inside && byteprint(one) })}</Fragment>);

    const finger = useRef<{ x: number; y: number; at: number } | null>(null);
    const find = (event: SyntheticEvent) => {
        const at = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-entry], [data-last]')?.dataset : undefined;
        const one = at && menu.all.find(({ id }) => id === (at.entry ?? at.last));
        // Anywhere else the browser's own menu comes. The entry of the game stands for many pages.
        if (one) setPressed(one);
        else event.stopPropagation();
        return !!one;
    };
    // A long press belongs to the menu alone. Its end would become a click, which closes the menu again or opens the page: on a slow phone
    // long after it, so what counts is when the finger came and went, not when the page hears of it.
    const down = (event: TouchEvent) => {
        const one = event.touches[0];
        finger.current = find(event) && event.touches.length === 1 && one ? { x: one.clientX, y: one.clientY, at: event.timeStamp } : null;
    };
    const move = ({ touches }: TouchEvent) => {
        const one = touches[0];
        const from = finger.current;
        if (from && one && Math.hypot(one.clientX - from.x, one.clientY - from.y) > 10) finger.current = null;
    };
    const lift = (event: TouchEvent) => {
        const from = finger.current;
        finger.current = null;
        // What is pressed in the menu itself comes through here too.
        if (!(event.target instanceof Node && event.currentTarget.contains(event.target))) return;
        const open = !!event.currentTarget.querySelector('[data-popup-open]');
        const long = !!from && event.timeStamp - from.at >= LONG;
        if (!open && !long) return;
        event.preventDefault();
        // The page was too busy to open it while the finger was there.
        if (!open && from) event.target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: from.x, clientY: from.y }));
    };
    const liking = pressed && stars.includes(key(pressed.id));
    const about = pressed && (
        <>
            <DropdownMenuItem icon={liking ? StarOff : Star} onClick={() => star(pressed)}>
                {liking ? t('Remove from favourites') : t('Add to favourites')}
            </DropdownMenuItem>
            <DropdownMenuItem icon={ExternalLink} onClick={() => window.open(pathOf(pressed.from), '_blank', 'noopener')}>
                {t('Open in a new tab')}
            </DropdownMenuItem>
        </>
    );

    const head = ({ id, title, icon }: Menu['folds'][number]) => (
        <button
            type='button'
            className={cn('roost-fold', across && 'shrink-0')}
            data-group={id}
            data-here={id === here ? '' : undefined}
            aria-expanded={isOpen(id)}
            aria-controls={`roost-fold-${id}`}
            onClick={() => press(id)}
        >
            <Icon name={icon} />
            <span className='roost-name min-w-0 flex-1 truncate'>{title}</span>
            <span className='roost-news' aria-hidden />
            <ChevronDown className='roost-turn' aria-hidden />
        </button>
    );
    const body = ({ id, title, items }: Menu['folds'][number]) => (
        <div id={`roost-fold-${id}`} role='group' aria-label={title} hidden={!isOpen(id)} className={cn('roost-folded', across ? 'flex flex-wrap items-center gap-x-1' : shape)}>
            {listed(items)}
        </div>
    );

    return (
        <nav ref={box} aria-label={area.kind === 'server' ? area.name : areaTitle('admin')} className='roost-folds min-w-0' data-across={across ? '' : undefined}>
            {!across && <p className='roost-title truncate px-1 text-sm font-bold text-foreground'>{area.kind === 'server' ? area.name : areaTitle('admin')}</p>}
            <div className='contents' onContextMenuCapture={find} onTouchStartCapture={down} onTouchMoveCapture={move} onTouchEndCapture={lift} onTouchCancelCapture={() => (finger.current = null)}>
                <ContextDropdownMenu className={across ? 'flex min-w-0 flex-wrap items-center gap-x-1' : shape} items={about}>
                    {places && <AreaPlaces area={area} at='before' />}
                    {listed(top.slice(0, 1))}
                    {game && link(game.opens, { id: GAME, name: game.name, icon: game.icon, lit: game.here })}
                    {listed(top.slice(1))}
                    {liked.length > 0 && <div role='group' aria-label={t('Favourites')} className='contents'>{listed(liked.filter((one) => !top.includes(one)))}</div>}
                    {/* One alone would only say again what is open. */}
                    {last.length > 1 && !across && (
                        <div role='group' aria-label={t('Used last')} className='roost-last'>
                            {last.map((one) => (
                                <Fragment key={one.id}>{link(one, { small: true })}</Fragment>
                            ))}
                        </div>
                    )}
                    {folds.map((fold) => (
                        <Fragment key={fold.id}>{across ? head(fold) : <div className='roost-group'>{head(fold)}{body(fold)}</div>}</Fragment>
                    ))}
                    {across && folds.map((fold) => <div key={fold.id} className='contents'>{body(fold)}</div>)}
                    {places && <AreaPlaces area={area} at='after' />}
                </ContextDropdownMenu>
            </div>
        </nav>
    );
}
