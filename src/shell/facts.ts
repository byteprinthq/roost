import { bytesToString, useServerResources } from '@pterodactyl/sdk';
import type { ServerCardModel, ServerStatMetric } from '@pterodactyl/sdk/theme';
import { useLook, type Look } from '../look';
import { useStates } from './stateOf';
import { t } from '../lang';

/** One thing to know about a server. */
export interface Fact {
    readonly id: string;
    readonly label: string;
    readonly text: string;
    /** To sort by. */
    readonly value: number;
    readonly metric?: ServerStatMetric;
}

export function since(ms: number): string {
    const minutes = Math.floor(ms / 60_000);
    if (ms <= 0) return t('Not running');
    if (minutes < 1) return t('{{number}} s', { number: Math.floor(ms / 1000) });
    const [days, hours] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60)];
    return [days && t('{{number}} d', { number: days }), hours && t('{{number}} h', { number: hours }), !days && t('{{number}} min', { number: minutes % 60 })].filter(Boolean).join(' ');
}

/** "1.2 GiB", "1.2 of 4 GiB" or "30%", as the owner wants to read it. */
export function amount(metric: ServerStatMetric, kind: 'percent' | 'bytes', amounts: Look['amounts']): string {
    const { value, limit } = metric;
    const write = (one: number) => (kind === 'percent' ? `${one.toFixed(one < 10 && one > 0 ? 1 : 0)}%` : bytesToString(one));
    if (limit <= 0 || amounts === 'used') return write(value);
    if (amounts === 'share') return `${((value / limit) * 100).toFixed(0)}%`;
    if (kind === 'percent') return t('{{part}} of {{all}}', { part: value.toFixed(value < 10 ? 1 : 0), all: write(limit) });
    // Both in the unit of the limit: that is short enough for a tile, and easier to compare.
    const [most, unit] = bytesToString(limit).split(' ');
    const step = limit / (Number.parseFloat(most) || 1);
    return t('{{part}} of {{all}}', { part: Number((value / step).toFixed(value / step < 10 ? 1 : 0)), all: `${most} ${unit}` });
}

/** The numbers of a server that the owner wants in the list. */
export function useFacts(item: ServerCardModel): Fact[] {
    const look = useLook();
    const { state, uuid } = item;
    const on = useStates()(item) !== 'offline' && state.kind === 'ready';
    // The panel has this answer already: the list asks for it.
    const more = useServerResources((look.showNetwork || look.showUptime) && on ? uuid : '').data?.attributes.resources;
    if (state.kind !== 'ready' || !on) return [];
    const { amounts } = look;
    const list: (Fact | false)[] = [
        look.showCpu && { id: 'cpu', label: 'CPU', text: amount(state.cpu, 'percent', amounts), value: state.cpu.value, metric: state.cpu },
        look.showMemory && { id: 'memory', label: t('Memory'), text: amount(state.memory, 'bytes', amounts), value: state.memory.value, metric: state.memory },
        look.showDisk && { id: 'disk', label: t('Disk'), text: amount(state.disk, 'bytes', amounts), value: state.disk.value, metric: state.disk },
        look.showNetwork && { id: 'network', label: t('Traffic'), text: more ? bytesToString(more.network_rx_bytes + more.network_tx_bytes) : '…', value: more ? more.network_rx_bytes + more.network_tx_bytes : 0 },
        look.showUptime && { id: 'uptime', label: t('Running for'), text: more ? since(more.uptime) : '…', value: more?.uptime ?? 0 },
    ];
    return list.filter((one): one is Fact => one !== false);
}
