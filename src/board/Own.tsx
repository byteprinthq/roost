import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { bytesToString, cn, usePanelLocation, useServerResources } from '@pterodactyl/sdk';
import type { ServerStatMetric } from '@pterodactyl/sdk/theme';
import { pictureOf, useLook } from '../look';
import Icon from '../shell/Icon';
import Meter, { Ring } from '../shell/Meter';
import { amount, since } from '../shell/facts';
import { serverHere, totals } from '../shell/state';
import Words from '../words';
import { World } from '../world/World';
import { shows, type Block } from './blocks';
import { t, tongue } from '../lang';

/** The blocks an owner fills. */
export default function Own({ block }: { block: Block }) {
    const look = useLook();
    const { kind, title, text, url, icon, scene } = block;
    const picture = pictureOf(look, block.picture);
    const away = url && !url.startsWith('/') ? { target: '_blank', rel: 'noreferrer noopener' } : {};

    if (kind === 'clock') return <Clock block={block} />;
    if (kind === 'number') return <Count block={block} />;
    if (kind === 'space') return <div className='roost-space h-full' />;
    if (kind === 'divider')
        return (
            <div className='roost-divider flex h-full items-center gap-4' role='separator'>
                <span className='h-px flex-1 bg-border' />
                {title && <span className='max-w-[80%] truncate text-sm font-bold'>{title}</span>}
                {title && <span className='h-px flex-1 bg-border' />}
            </div>
        );
    if (kind === 'text')
        return (
            <section className='roost-box roost-text p-5 wrap-anywhere'>
                {title && (
                    <h2 className='mb-1.5 flex items-center gap-2 text-lg font-bold'>
                        <Icon name={icon} size={20} />
                        {title}
                    </h2>
                )}
                {text && <Words text={text} />}
            </section>
        );
    if (kind === 'link')
        return (
            <a href={url ?? '/'} {...away} className='roost-key size-full flex-col gap-2 text-sm'>
                {icon ? <Icon name={icon} size={24} /> : <ExternalLink className='size-6' aria-hidden />}
                <span className='max-w-full truncate px-3'>{title}</span>
            </a>
        );
    const scenery = (
        <>
            <World scene={scene ?? 'fjord'} seed={block.id} width={block.w > 6 ? 1500 : 800} picture={picture} className='absolute inset-0' />
            {title && <span className='roost-plate absolute start-3.5 bottom-3.5 max-w-[calc(100%-1.75rem)] truncate px-4 py-2 font-bold'>{title}</span>}
        </>
    );
    const shape = 'roost-picture relative block size-full overflow-hidden';
    return url ? (
        <a href={url} {...away} aria-label={title || t('Picture')} className={shape}>
            {scenery}
        </a>
    ) : (
        <div className={shape}>{scenery}</div>
    );
}

function Tile({ block, children, below, side }: { block: Block; children: string; below?: React.ReactNode; side?: React.ReactNode }) {
    return (
        <div className={cn('roost-box roost-stat flex h-full min-w-0 gap-3 overflow-hidden px-4 py-3', side ? 'items-center' : 'flex-col justify-center gap-2')}>
            {side}
            <div className='min-w-0'>
                <p className='roost-stat-name flex items-center gap-1.5 text-xs text-muted-foreground'>
                    <Icon name={block.icon} size={14} />
                    <span className='truncate'>{block.title || t(shows[block.shows ?? '']?.name ?? '')}</span>
                </p>
                <p className='roost-stat-value mt-1 truncate text-lg leading-tight font-bold tabular-nums'>
                    <bdi>{children}</bdi>
                </p>
            </div>
            {below}
        </div>
    );
}

/** The time here, or where the owner's clock stands. */
function Clock({ block }: { block: Block }) {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        // Turns with the minute.
        let timer = 0;
        const turn = () => {
            setNow(new Date());
            timer = window.setTimeout(turn, 60_050 - (Date.now() % 60_000));
        };
        timer = window.setTimeout(turn, 60_050 - (Date.now() % 60_000));
        return () => clearTimeout(timer);
    }, []);
    const shown = block.shows ?? 'time';
    const zone = block.zone ? { timeZone: block.zone } : {};
    const say = (options: Intl.DateTimeFormatOptions) => {
        try {
            return new Intl.DateTimeFormat(tongue, { ...options, ...zone }).format(now);
        } catch {
            return new Intl.DateTimeFormat(tongue, options).format(now);
        }
    };
    const time = say({ hour: '2-digit', minute: '2-digit' });
    const date = say({ weekday: 'long', day: 'numeric', month: 'long' });
    return (
        <div className='roost-box roost-clock @container flex h-full flex-col justify-center overflow-hidden px-4 py-3'>
            {(block.title || block.zone) && <p className='truncate text-xs text-muted-foreground'>{block.title || block.zone?.split('/').at(-1)?.replaceAll('_', ' ')}</p>}
            {shown !== 'date' && <p className='truncate text-[clamp(1.25rem,18cqi,3rem)] leading-tight font-bold tabular-nums'>{time}</p>}
            {shown !== 'time' && <p className={shown === 'date' ? 'text-lg leading-tight font-bold' : 'truncate text-sm text-muted-foreground'}>{date}</p>}
        </div>
    );
}

/** One number: of the server this page belongs to, or of all servers in the list. */
function Count({ block }: { block: Block }) {
    const { pathname } = usePanelLocation();
    return pathname.startsWith('/server/') ? <OfServer block={block} /> : <OfAll block={block} />;
}

function OfAll({ block }: { block: Block }) {
    const all = totals.use();
    const shown = block.shows ?? 'running';
    if (!all) return <Tile block={block}>…</Tile>;
    if (shown === 'servers') return <Tile block={block}>{String(all.servers)}</Tile>;
    const on = all.items.flatMap(({ state }) => (state.kind === 'ready' ? [state] : []));
    if (shown === 'running') return <Tile block={block}>{t('{{part}} of {{all}}', { part: on.filter((state) => state.power === 'running').length, all: all.items.length })}</Tile>;
    const sum = on.reduce((total, state) => total + (state[shown as 'cpu' | 'memory' | 'disk']?.value ?? 0), 0);
    return <Tile block={block}>{shown === 'cpu' ? `${sum.toFixed(0)}%` : bytesToString(sum)}</Tile>;
}

function OfServer({ block }: { block: Block }) {
    const look = useLook();
    const uuid = serverHere.use();
    const { data } = useServerResources(uuid?.uuid ?? '');
    const now = data?.attributes;
    const shown = block.shows ?? 'cpu';
    if (!now || !uuid) return <Tile block={block}>…</Tile>;
    const use = now.resources;
    if (shown === 'uptime') return <Tile block={block}>{since(use.uptime)}</Tile>;
    if (shown === 'network') return <Tile block={block}>{t('{{in}} in, {{out}} out', { in: bytesToString(use.network_rx_bytes), out: bytesToString(use.network_tx_bytes) })}</Tile>;
    const [value, limit] = { cpu: [use.cpu_absolute, uuid.cpu], memory: [use.memory_bytes, uuid.memory * 1048576], disk: [use.disk_bytes, uuid.disk * 1048576] }[shown as 'cpu'] ?? [0, 0];
    const part = limit > 0 ? value / limit : 0;
    const metric: ServerStatMetric = { value, limit, alarm: part > 0.9 ? 'danger' : part > 0.8 ? 'warning' : null };
    const ring = look.meters === 'ring' && limit > 0;
    const label = block.title || t(shows[shown].name);
    return (
        <Tile block={block} side={ring && <Ring label={label} metric={metric} size={56} />} below={!ring && <Meter label={label} metric={metric} name={`${uuid.uuid}:${shown}`} />}>
            {amount(metric, shown === 'cpu' ? 'percent' : 'bytes', look.amounts)}
        </Tile>
    );
}
