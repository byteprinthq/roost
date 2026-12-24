import { CopyOnClick, bytesToString, cn, usePanelLocation } from '@pterodactyl/sdk';
import type { ReactNode } from 'react';
import type { ServerStatMetric, ViewProps } from '@pterodactyl/sdk/theme';
import { useLook } from '../look';
import Meter, { Ring } from '../shell/Meter';
import { amount, since } from '../shell/facts';
import { t } from '../lang';

function Tile({ label, children, metric, limit, name }: { label: string; children: ReactNode; metric?: ServerStatMetric; limit?: string; /** Whose number it is. */ name?: string }) {
    const { meters } = useLook();
    const tone = metric?.alarm === 'danger' ? 'text-destructive' : metric?.alarm === 'warning' ? 'text-warning' : '';
    const ring = meters === 'ring' && metric && metric.limit > 0;

    return (
        <div className={cn('roost-box roost-stat flex h-full min-w-0 gap-3 overflow-hidden px-4 py-3 *:last:shrink-0', ring ? 'items-center *:last:shrink' : 'flex-col justify-center gap-2')}>
            {ring && <Ring label={label} metric={metric} size={56} />}
            <div className='min-w-0 space-y-1.5'>
                <p className='roost-stat-name text-xs text-muted-foreground'>{label}</p>
                <p className={cn('roost-stat-value text-lg leading-tight font-bold tabular-nums', !limit && 'truncate', tone)}>
                    {/* "2.2 GiB of 4.9 GiB" turns round for people who read from the right, each of the two numbers does not. On a phone the second goes below. */}
                    <bdi className={limit && 'rtl:[direction:rtl]'}>
                        {limit ? <bdi className='whitespace-nowrap'>{children}</bdi> : children}
                        {limit && ' '}
                        {limit && <span className='inline-block whitespace-nowrap text-xs max-sm:block font-normal text-muted-foreground'>{t('of {{all}}', { all: limit })}</span>}
                    </bdi>
                </p>
            </div>
            {metric && !ring && <Meter label={label} metric={metric} name={name ?? label} />}
        </div>
    );
}

/** What the server uses, a tile for each number. They change while the server runs. `only-cpu` as class draws that one alone. */
export default function ServerNumbers({ model, className }: ViewProps<'server.stats'>) {
    const { cpu, memory, disk, network } = model;
    const { amounts } = useLook();
    const { pathname } = usePanelLocation();
    const server = pathname.split('/')[2] ?? '';
    const tile = (id: string, label: string, metric: ServerStatMetric, kind: 'percent' | 'bytes') => (
        <Tile label={label} metric={metric} name={`${server}:${id}:live`} limit={metric.limit > 0 && amounts !== 'share' ? amount({ ...metric, value: metric.limit }, kind, 'used') : undefined}>
            {amount(metric, kind, amounts === 'share' ? 'share' : 'used')}
        </Tile>
    );

    const tiles: Record<string, ReactNode> = {
        cpu: tile('cpu', 'CPU', cpu, 'percent'),
        memory: tile('memory', t('Memory'), memory, 'bytes'),
        disk: tile('disk', t('Disk'), disk, 'bytes'),
        uptime: <Tile label={t('Running for')}>{since(model.uptime)}</Tile>,
        traffic: (
            <Tile label={t('Received, sent')}>
                <span className='flex flex-col text-sm leading-snug rtl:items-end'>
                    <span>{bytesToString(network.rx)}</span>
                    <span>{bytesToString(network.tx)}</span>
                </span>
            </Tile>
        ),
        address: (
            <Tile label={t('Address')}>
                {model.address ? (
                    <CopyOnClick text={model.address}>
                        <span dir='ltr' className='block cursor-pointer truncate text-base max-sm:text-sm rtl:text-right'>{model.address}</span>
                    </CopyOnClick>
                ) : (
                    t('None')
                )}
            </Tile>
        ),
    };
    const only = /\bonly-(\w+)/.exec(className ?? '')?.[1];
    if (only) return tiles[only] ?? null;

    return (
        <div className={cn('grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 xl:grid-cols-6', className)}>
            {Object.entries(tiles).map(([name, tile]) => (
                <div key={name} className='min-w-0'>
                    {tile}
                </div>
            ))}
        </div>
    );
}
