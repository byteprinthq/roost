import { soon } from '../ahead';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, Keyboard, Layers, LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, UserRound, X } from 'lucide-react';
import { Avatar, DropdownMenu, DropdownMenuItem, PanelLink, SpinnerOverlay, cn, usePanelLocation, usePanelNavigate } from '@pterodactyl/sdk';
import { Main, Slot, View, type ViewProps } from '@pterodactyl/sdk/theme';
import { preview, useLook } from '../look';
import { markPage } from '../rules';
import Alerts from '../shell/Alerts';
import { PageBoard } from '../board/Board';
import { useSort } from '../board/drag';
import { arranged } from '../content';
import AreaMenu, { AreaPlaces, EntryIcon, useEntries } from '../shell/AreaMenu';
import { areaItems } from '../menu/entries';
import Folded, { useRows } from '../menu/Folded';
import Remember, { Fade } from '../menu/Remember';
import { Ask } from '../menu/shown';
import { person as signedIn } from '../menu/used';
import { useMenu, type Menu as Groups } from '../menu/useMenu';
import Back from '../shell/Back';
import { fitting } from '../shell/fitting';
import { Drawn } from '../shell/Icon';
import KeyList from '../shell/KeyList';
import Links from '../shell/Links';
import { useKept } from '../shell/kept';
import { useKeys, ways } from '../shell/keys';
import { arranger, designer, isPopup, openWindow, search } from '../shell/state';
import { useWide } from '../shell/useMedia';
import { late, t } from '../lang';

const Studio = lazy(() => import('../designer/Studio'));
const Preview = lazy(() => import('../designer/Preview'));

/** Everything around the page. */
export default function Frame(props: ViewProps<'layout.app'>) {
    const { model, children } = props;
    const { area, brand, user, scheme, setScheme } = model;
    Object.assign(signedIn, { uuid: user.uuid, rootAdmin: user.rootAdmin });
    late.use();
    const look = useLook();
    const wide = useWide();
    const [narrow, setNarrow] = useKept('menu-as');
    const [open, setOpen] = useState(false);
    const [keys, setKeys] = useState(false);
    const { pathname } = usePanelLocation();
    const navigate = usePanelNavigate();
    const designing = designer.use();
    const find = search.use();

    // On phones every menu is a sheet with names, whatever the owner chose for big screens.
    const top = wide && look.menu === 'top';
    // The preview shows the choice for everybody, not the own one.
    const menu = (!preview && wide && !top && narrow) || look.menu;
    const rail = wide && menu === 'rail';
    // Keys in one column or two where the owner wants them, and in the sheet of a phone.
    const tiles = !top && !rail && (menu !== 'wide' || !wide);
    const one = wide && tiles && menu === 'stack';
    const shape = rail ? 'roost-tiles roost-one' : tiles ? cn('roost-tiles', one && 'roost-one') : 'flex flex-col gap-(--roost-menu-gap)';
    // On a server, in the account and in the admin area only what belongs there: an arrow leads back.
    const alone = look.focus && area.kind !== 'dashboard';
    const switchScheme = setScheme && (() => setScheme(scheme === 'dark' ? 'light' : 'dark'));
    const list = ways(model);
    const groups = useMenu(area.kind === 'dashboard' ? null : area);

    useEffect(() => setOpen(false), [pathname]);
    useLayoutEffect(() => markPage(pathname), [pathname]);
    useKeys(
        look.shortcuts,
        {
            '?': () => setKeys(true),
            '/': () => find?.(),
            ...(top ? {} : { m: () => (wide ? setNarrow(rail ? 'wide' : 'rail') : setOpen(!open)) }),
            ...(switchScheme ? { l: switchScheme } : {}),
            ...(area.kind === 'server' && look.windows && wide ? { w: () => openWindow('console') } : {}),
        },
        (letter) => {
            const way = list.find((one) => one.letter === letter);
            if (way) void navigate({ ...way.destination, ...soon });
            return way !== undefined;
        }
    );

    const name = brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} className='roost-logo' /> : <span className='truncate'>{brand.name}</span>;
    const main = useRef<HTMLElement>(null);
    const edit = arranger.use();
    const entries = useEntries('main', model.links);
    const order = useSort(
        main,
        entries.map((link) => link.id),
        ':scope > .roost-item[data-entry]',
        edit && !alone ? (ids) => edit.setOrder('main', ids) : null
    );
    const fits = fitting(entries);
    const links = arranged(entries, order).map((link) => (
        <PanelLink {...soon} key={link.id} data-entry={link.id} data-key={`main:${link.id}`} destination={link.destination} exact={link.exact} className='roost-item'>
            <EntryIcon entry={`main:${link.id}`} icon={fits[link.id]} />
            <span className='roost-name min-w-0 flex-1 truncate'>{t(link.label)}</span>
        </PanelLink>
    ));
    const home = (
        <PanelLink {...soon} destination={{ to: '/' }} exact className='roost-item'>
            <ArrowLeft className='size-4.5 shrink-0 rtl:-scale-x-100' aria-hidden />
            <span className='roost-name min-w-0 flex-1 truncate'>{t('All servers')}</span>
        </PanelLink>
    );
    const Scheme = scheme === 'dark' ? Sun : Moon;
    const tool = (label: string, Icon: typeof Sun, act: () => void, more?: object) => (
        <button type='button' title={label} aria-label={label} onClick={act} className='roost-item' {...more}>
            <Icon className='size-4.5 shrink-0' aria-hidden />
        </button>
    );
    const tools = (
        <>
            {switchScheme && tool(scheme === 'dark' ? t('Light look') : t('Dark look'), Scheme, switchScheme)}
            {wide && look.shortcuts && tool(t('Shortcuts'), Keyboard, () => setKeys(true))}
            {tool(t('Sign out'), LogOut, model.signOut)}
            {wide && !top && tool(t('Icons only'), PanelLeftClose, () => setNarrow('rail'), { 'aria-expanded': true, 'aria-controls': 'roost-menu' })}
        </>
    );
    /** With icons only, everything about the person is behind their picture. */
    const person = (
        <DropdownMenu
            className='w-52'
            triggerClassName='roost-item roost-person'
            triggerContent={
                <>
                    <i aria-hidden className='contents'><Avatar name={user.uuid} image={user.avatar ?? undefined} size={26} /></i>
                    <span className='roost-name'>{user.username}</span>
                </>
            }
        >
            <DropdownMenuItem icon={UserRound} destination={{ to: '/account' }}>
                {t('Account')}
            </DropdownMenuItem>
            {switchScheme && (
                <DropdownMenuItem icon={Scheme} onClick={switchScheme}>
                    {scheme === 'dark' ? t('Light look') : t('Dark look')}
                </DropdownMenuItem>
            )}
            {look.shortcuts && (
                <DropdownMenuItem icon={Keyboard} onClick={() => setKeys(true)}>
                    {t('Shortcuts')}
                </DropdownMenuItem>
            )}
            <DropdownMenuItem icon={PanelLeftOpen} onClick={() => setNarrow('wide')}>
                {t('Show names')}
            </DropdownMenuItem>
            <DropdownMenuItem icon={LogOut} onClick={model.signOut}>
                {t('Sign out')}
            </DropdownMenuItem>
        </DropdownMenu>
    );
    const popup = isPopup();

    return (
        <div className={cn('roost roost-frame min-h-dvh', !top && 'lg:flex')}>
            <SpinnerOverlay visible={model.signingOut} fixed />
            <div className='roost-back' aria-hidden />
            {area.kind === 'server' && <Ask server={area.identifier} about={area.server} items={area.nav.items} />}
            <Fade />
            {!popup && area.kind !== 'dashboard' && <Remember area={area} />}
            {!popup && (
                <>
                    {!wide && (
                        <header className='sticky top-0 z-20 flex h-14 items-center border-b border-border bg-sidebar px-4'>
                            <PanelLink {...soon} destination={{ to: '/' }} className='flex min-w-0 items-center text-lg font-bold text-foreground no-underline'>
                                {name}
                            </PanelLink>
                        </header>
                    )}
                    <Side
                        groups={groups}
                        first={(alone ? 1 : entries.length) + 1}
                        rest={area.kind === 'dashboard' ? 0 : areaItems(area).length}
                        className={cn(
                            'border-border bg-sidebar',
                            wide && top && 'sticky top-0 z-20 border-b',
                            wide && !top && 'roost-side sticky top-0 z-20 flex h-dvh shrink-0 flex-col gap-3 border-e py-3.5',
                            wide && !top && (rail ? 'roost-rail w-(--roost-rail) px-2.5' : one ? 'w-30 px-2.5' : 'w-sidebar px-3'),
                            !wide && 'fixed inset-x-0 top-0 bottom-16 z-40 flex-col gap-5 overflow-y-auto p-4',
                            !wide && (open ? 'roost-enter flex' : 'hidden')
                        )}
                    >
                        {top ? (
                            <div className='page-width flex h-14 items-center gap-1'>
                                <PanelLink {...soon} destination={{ to: '/' }} className='me-3 flex min-w-0 items-center text-lg font-bold text-foreground no-underline'>
                                    {name}
                                </PanelLink>
                                <nav ref={main} aria-label={t('Main menu')} className={cn('flex min-w-0 flex-1 items-center gap-1', edit && !alone && 'roost-sorting')}>
                                    <Slot name='nav.items.before' compact />
                                    {alone ? home : links}
                                    <Links place='menu' />
                                    <Slot name='nav.items.after' compact />
                                </nav>
                                <View name='app.search' />
                                {tools}
                                <i aria-hidden className='contents'><Avatar name={user.uuid} image={user.avatar ?? undefined} size={28} /></i>
                            </div>
                        ) : (
                            <>
                                {wide && (
                                    <PanelLink {...soon}
                                        destination={{ to: '/' }}
                                        className={cn('flex min-h-9 shrink-0 items-center text-lg font-bold text-foreground no-underline', rail ? 'roost-item roost-home justify-center' : one ? 'justify-center text-sm' : 'px-3')}
                                    >
                                        {rail && !brand.logoUrl ? <span aria-label={brand.name}>{[...brand.name][0]}</span> : name}
                                    </PanelLink>
                                )}
                                <div className={cn('flex flex-col gap-4', wide && 'roost-scroll -mx-1.5 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1.5 py-1')}>
                                <nav ref={main} aria-label={t('Main menu')} className={cn(shape, area.kind !== 'dashboard' && 'roost-within', edit && !alone && 'roost-sorting')}>
                                    <Slot name='nav.items.before' compact={rail} />
                                    {alone ? (
                                        home
                                    ) : (
                                        links
                                    )}
                                    <View name='app.search' />
                                    <Slot name='nav.items.after' compact={rail} />
                                </nav>
                                {groups && (area.kind === 'server' || area.kind === 'admin') ? <Folded area={area} menu={groups} places={!rail} shape={shape} /> : area.kind !== 'dashboard' && <AreaMenu area={area} places={!rail} shape={shape} />}
                                </div>
                                <div className='mt-auto flex shrink-0 flex-col gap-0.5 border-t border-border pt-3'>
                                    <Links place='menu' />
                                    {rail || one ? (
                                        person
                                    ) : (
                                        <>
                                            <PanelLink {...soon} destination={{ to: '/account' }} className='roost-item roost-person'>
                                                <i aria-hidden className='contents'><Avatar name={user.uuid} image={user.avatar ?? undefined} size={22} /></i>
                                                <span className='roost-name min-w-0 flex-1 truncate'>{user.username}</span>
                                            </PanelLink>
                                            <div className='flex gap-1'>{tools}</div>
                                        </>
                                    )}
                                </div>
                            </>
                        )}
                        {top && area.kind !== 'dashboard' && (
                            <div className='border-t border-border'>
                                <div className='page-width py-1'>
                                    {groups && area.kind !== 'account' ? <Folded area={area} menu={groups} places across shape='' /> : <AreaMenu area={area} places across />}
                                </div>
                            </div>
                        )}
                    </Side>
                </>
            )}
            <div className={cn('min-w-0 flex-1', !wide && !popup && 'pb-16')}>
                {!popup && <Above rail={rail} area={area} />}
                {!popup && area.kind !== 'server' && area.kind !== 'dashboard' && <Back area={area} />}
                <Main>{area.kind === 'dashboard' ? <PageBoard>{children}</PageBoard> : children}</Main>
                {look.footer && <p className='page-width pb-6 text-center text-xs text-muted-foreground'>{look.footer}</p>}
                <p className='page-width pb-6 text-center text-xs text-muted-foreground' dir='ltr'>
                    Byteprint by{' '}
                    <a href='https://zrzur.com' target='_blank' rel='noopener noreferrer' className='underline-offset-4 hover:text-foreground hover:underline'>
                        Zrzur
                    </a>{' '}
                    &copy; 2026
                </p>
            </div>
            {!wide && !popup && (
                <nav aria-label={t('Quick')} className='fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-4 border-t border-border bg-sidebar text-xs'>
                    <PanelLink {...soon} destination={{ to: '/' }} exact className={quick}>
                        <Layers className='size-5' aria-hidden />{' '}{t('Servers')}
                    </PanelLink>
                    <button type='button' onClick={() => find?.()} className={quick}>
                        <Search className='size-5' aria-hidden />{' '}{t('Search')}
                    </button>
                    <PanelLink {...soon} destination={{ to: '/account' }} className={quick}>
                        <UserRound className='size-5' aria-hidden />{' '}{t('Account')}
                    </PanelLink>
                    <button type='button' aria-expanded={open} aria-controls='roost-menu' onClick={() => setOpen(!open)} className={quick}>
                        {open ? <X className='size-5' aria-hidden /> : <Menu className='size-5' aria-hidden />}{' '}{t('Menu')}
                    </button>
                </nav>
            )}
            <Drawn />
            <KeyList
                open={keys}
                onClose={() => setKeys(false)}
                ways={list}
                others={[
                    ['/', t('Search')],
                    ['Shift F10', t('On an entry of the menu: favourites')],
                    ...(top ? [] : ([['M', t('Menu')]] as const)),
                    ...(switchScheme ? ([['L', t('Light or dark')]] as const) : []),
                    ...(look.windows ? ([['W', t('Console window, on a server')]] as const) : []),
                    ['?', t('This list')],
                ]}
            />
            {user.rootAdmin && (preview || designing) && <Suspense>{preview ? <Preview {...props} /> : <Studio {...props} />}</Suspense>}
        </div>
    );
}

/** The box of the menu. It knows how many keys there are, so that they fit on a low screen. */
function Side({ groups, first, rest, className, children }: { groups: Groups | null; first: number; rest: number; className: string; children: ReactNode }) {
    return groups ? (
        <Counted groups={groups} first={first} className={className}>
            {children}
        </Counted>
    ) : (
        <aside id='roost-menu' style={{ '--n': first + rest } as CSSProperties} className={className}>
            {children}
        </aside>
    );
}
function Counted({ groups, first, className, children }: { groups: Groups; first: number; className: string; children: ReactNode }) {
    return (
        <aside id='roost-menu' style={{ '--n': first + useRows(groups, className.includes('roost-rail')) } as CSSProperties} className={className}>
            {children}
        </aside>
    );
}

const quick =
    'roost-press flex cursor-pointer flex-col items-center justify-center gap-1 text-muted-foreground no-underline transition-[color,scale] data-[status=active]:text-foreground data-[status=active]:[&_svg]:text-accent';

/** Above the page: links, alerts, and what extensions add to a menu that only has room for icons. */
function Above({ rail, area }: { rail: boolean; area: ViewProps<'layout.app'>['model']['area'] }) {
    return (
        <div className='page-width empty:hidden *:mt-4'>
            {rail && area.kind !== 'dashboard' && (
                <div className='flex min-w-0 flex-wrap items-center gap-2 overflow-hidden [&:not(:has(>:not(.roost-host:empty)))]:hidden'>
                    <AreaPlaces area={area} at='before' />
                    <AreaPlaces area={area} at='after' />
                </div>
            )}
            <div className='flex flex-wrap justify-end gap-1 empty:hidden'>
                <Links place='top' />
            </div>
            <Alerts places={area.kind === 'dashboard' ? ['everywhere', 'servers'] : ['everywhere']} />
        </div>
    );
}
