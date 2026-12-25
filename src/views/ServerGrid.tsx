import { soon } from '../ahead';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { DoorOpen } from 'lucide-react';
import { Button, CopyOnClick, PanelLink, Spinner, Switch, cn } from '@pterodactyl/sdk';
import { Slot, View, type ServerListItem, type ViewProps } from '@pterodactyl/sdk/theme';
import Board from '../board/Board';
import type { Block } from '../board/blocks';
import { useLook } from '../look';
import Fact from '../shell/Fact';
import Power from '../shell/Power';
import State from '../shell/StateSign';
import { useFacts } from '../shell/facts';
import { useGlide } from '../shell/glide';
import { totals } from '../shell/state';
import { useStates } from '../shell/stateOf';
import { useWide } from '../shell/useMedia';
import { ServerWorld, World } from '../world/World';
import { Folder, IntoFolder, NewFolder, useSections } from './list/Folders';
import Lines, { Names } from './list/Lines';
import Table from './list/Table';
import { t } from '../lang';

function Pages({ model }: ViewProps<'dashboard.serverList'>) {
    const { pagination, actions } = model;
    if (!pagination || pagination.totalPages < 2) return null;
    const { currentPage, totalPages } = pagination;

    return (
        <nav aria-label={t('Pages')} className='mt-8 flex items-center justify-center gap-4 text-sm tabular-nums'>
            <Button size='small' color='grey' disabled={currentPage === 1} onClick={() => actions.setPage(currentPage - 1)}>
                {t('Previous')}
            </Button>
            {t('{{part}} of {{all}}', { part: currentPage, all: totalPages })}
            <Button size='small' color='grey' disabled={currentPage === totalPages} onClick={() => actions.setPage(currentPage + 1)}>
                {t('Next')}
            </Button>
        </nav>
    );
}

/** The chosen world, large. The one before stays under it while the new one appears. */
function Stage({ item, tall }: { item: ServerListItem; /** As high as its block, or beside the list with its numbers below. */ tall: boolean | 'beside' }) {
    const shown = useRef<ServerListItem[]>([]);
    const last = shown.current.at(-1);
    shown.current = last?.uuid === item.uuid ? [...shown.current.slice(0, -1), item] : [...shown.current.slice(-1), item];
    const { description, address } = item;
    const facts = useFacts(item);
    const look = useLook();
    const wordOf = useStates();
    const word = wordOf(item);

    return (
        <section aria-label={item.name} className={cn('roost-stage @container flex flex-col', tall === true && 'h-full max-h-none')}>
            <div className='relative min-h-0 flex-1'>
            {shown.current.map((one) => (
                <div key={one.uuid} className='roost-appear absolute inset-0'>
                    <ServerWorld server={one.server} state={wordOf(one)} width={1900} />
                </div>
            ))}
            <State state={word} className='absolute start-5 top-5 text-sm' />
            </div>
            <div className={cn('relative flex items-center gap-x-8 gap-y-4 bg-card px-6 pt-4.5 pb-5', tall === 'beside' ? 'flex-wrap' : '@max-xl:flex-wrap')}>
                <div className='min-w-0 flex-1 @max-xl:basis-full'>
                    <h2 dir='auto' className='truncate text-3xl leading-tight font-bold'>{item.name}</h2>
                    <p className='mt-1 truncate text-sm text-muted-foreground tabular-nums'>
                        {look.showNode && <span className='inline-block pe-4'>{item.server.attributes.node}</span>}
                        {!look.showAddress ? null : address ? (
                            <CopyOnClick text={address}>
                                <span className='cursor-pointer hover:text-foreground'>{address}</span>
                            </CopyOnClick>
                        ) : (
                            t('No address')
                        )}
                        {description && <span className='inline-block ps-4'>{description}</span>}
                    </p>
                </div>
                {facts.length > 0 && (
                    <div className={cn('flex gap-6 *:flex-1', tall === 'beside' ? 'w-full' : 'w-lg max-w-[42%] @max-5xl:hidden')}>
                        {facts.map((fact) => (
                            <Fact key={fact.id} fact={fact} server={item.uuid} large />
                        ))}
                    </div>
                )}
                <div className='flex shrink-0 gap-2.5'>
                    <Power item={item} large />
                    <PanelLink {...soon} destination={{ to: '/server/$id', params: { id: item.identifier } }} className='roost-key' data-shape='square' data-tone='main'>
                        <DoorOpen className='size-5' aria-hidden />{' '}{t('Enter')}
                    </PanelLink>
                </div>
            </div>
        </section>
    );
}

/** Arrow keys walk over the tiles like in the menu of a game. */
function walk(event: KeyboardEvent<HTMLUListElement>) {
    if (!event.key.startsWith('Arrow') || !(event.target as Element).matches('li > a')) return;
    const links = [...event.currentTarget.querySelectorAll<HTMLElement>(':scope > li > a')];
    const tops = links.map((link) => link.getBoundingClientRect().top);
    const columns = Math.max(1, tops.filter((top) => Math.abs(top - tops[0]) < 4).length);
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const step = { ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -columns, ArrowDown: columns }[event.key] ?? 0;
    const next = links[links.indexOf(event.target as HTMLElement) + step];
    if (!next) return;
    event.preventDefault();
    next.focus();
}

/** The screen where you choose a world. */
export default function ServerGrid(props: ViewProps<'dashboard.serverList'>) {
    const { model } = props;
    const look = useLook();
    const wide = useWide();
    const [picked, setPicked] = useState<string | null>(null);
    const timer = useRef(0);
    const others = model.scope === 'others';
    const rows = look.servers === 'rows';
    const { servers, runningOnPage } = model.totals;
    // On a phone the large one stands above the list, there the tiles do that better.
    const split = look.servers === 'split' && wide;
    const stage = wide && look.stage && !split;
    const sections = useSections(model.servers);
    const box = useRef<HTMLDivElement>(null);
    useGlide(box, `${look.servers}${sections?.map((one) => `${one.id}:${one.items.map((item) => item.uuid).join()}`).join() ?? ''}`);
    useEffect(() => {
        totals.set({ servers, items: model.servers });
        return () => totals.set(null);
    }, [servers, model.servers]);
    const wordOf = useStates();
    // Waits until every state is known, so the picture does not jump from one server to the next.
    const known = model.servers.every((one) => one.state.kind !== 'loading');
    const chosen = model.servers.find((one) => one.uuid === picked) ?? (known ? model.servers.find((one) => wordOf(one) === 'running') : undefined) ?? model.servers[0];
    // Somebody on the way to a button crosses other tiles, so a tile waits a moment before it takes over.
    const pick = (uuid: string, wait: number) => {
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setPicked(uuid), wait);
    };
    useEffect(() => () => clearTimeout(timer.current), []);
    const page = (block: Block) => {
        if (block.kind === 'stage') return stage && chosen ? <Stage item={chosen} tall={block.h > 0} /> : null;
        if (!chosen)
            return (
                <div className='roost-stage'>
                    <World scene='fjord' seed='nobody' width={1900} mood='dusk' />
                    <div className='roost-plate absolute start-5 bottom-5 px-6 py-5'>
                        <p className='text-xl font-bold'>{t('No servers here yet')}</p>
                        <p className='mt-1 text-sm text-muted-foreground'>{t('A server shows up as soon as somebody gives you one.')}</p>
                    </div>
                </div>
            );
        const draw = (items: readonly ServerListItem[]) =>
            look.servers === 'table' ? <Table items={items} /> : look.servers === 'list' ? <Lines items={items} /> : split ? <Names items={items} chosen={chosen?.uuid} choose={(uuid) => pick(uuid, 0)} /> : tiles(items);
        const list = sections ? (
            <div className={split ? 'space-y-3' : 'space-y-7'}>
                {sections.map((section) => (
                    <Folder key={section.id} section={section}>
                        {draw(section.items)}
                    </Folder>
                ))}
            </div>
        ) : (
            draw(model.servers)
        );
        if (!split) return <div ref={box}>{list}</div>;
        return (
            <div ref={box} className='roost-split'>
                <div className='roost-split-large'>
                    <Stage item={chosen} tall='beside' />
                </div>
                <div className='roost-split-list'>{list}</div>
            </div>
        );
    };
    const tiles = (items: readonly ServerListItem[]) => (
        <ul className={rows ? 'space-y-4' : 'roost-worlds'} onKeyDown={walk}>
            {items.map((item) => (
                <li
                    key={item.uuid}
                    className={cn('roost-tile', rows && 'sm:flex-row sm:flex-wrap sm:items-center')}
                    data-id={item.identifier}
                    data-glide={item.uuid}
                    data-on={stage && item.uuid === chosen?.uuid}
                    data-off={wordOf(item) === 'offline' ? '' : undefined}
                    onPointerEnter={(event) => event.pointerType === 'mouse' && pick(item.uuid, 140)}
                    onPointerLeave={() => clearTimeout(timer.current)}
                    onFocus={() => pick(item.uuid, 0)}
                >
                    <Slot name='dashboard.serverRow.before' data={item.server} />
                    <PanelLink {...soon} destination={{ to: '/server/$id', params: { id: item.identifier } }} aria-label={item.name} className={cn('min-w-0 flex-1 text-foreground no-underline', rows && 'p-3')}>
                        <View name='dashboard.serverCard' server={item.server} />
                    </PanelLink>
                    <Slot name='dashboard.serverRow.metrics.after' data={item.server} />
                    <div className={cn('flex gap-2 empty:hidden', rows ? 'justify-end p-3 sm:min-w-36' : 'roost-power absolute end-3 top-3')}>
                        <IntoFolder item={item} />
                        <Power item={item} />
                    </div>
                    <Slot name='dashboard.serverRow.after' data={item.server} />
                </li>
            ))}
        </ul>
    );

    return (
        <>
            <div className='mb-5 flex flex-wrap items-center justify-between gap-4'>
                <h1 className='text-[1.625rem] leading-tight font-bold'>
                    {others ? t('Other people\'s servers') : t('Your servers')}
                    {servers > 0 && (
                        <span className='inline-block ps-3 text-base font-normal text-muted-foreground tabular-nums'>
                            <bdi>{t('{{part}} of {{all}} running', { part: runningOnPage, all: model.servers.length })}</bdi>
                        </span>
                    )}
                </h1>
                <div className='flex flex-wrap items-center gap-4 empty:hidden'>
                    {model.servers.length > 0 && <NewFolder />}
                    {model.canViewOthers && <Switch checked={others} onChange={() => model.actions.setScope(others ? 'mine' : 'others')} label={t('Other people\'s')} controlPosition='end' />}
                </div>
            </div>
            <Slot name='dashboard.before' />
            {model.loading && <Spinner size='large' centered />}
            {(model.servers.length > 0 || !model.loading) && <Board name='home' page={page} />}
            <Pages {...props} />
            <Slot name='dashboard.after' />
        </>
    );
}
