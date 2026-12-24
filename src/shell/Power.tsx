import { Play, RotateCw, Square } from 'lucide-react';
import type { ServerListItem } from '@pterodactyl/sdk/theme';
import { ask, useStates } from './stateOf';
import { t } from '../lang';

/** Shows only what this person may do, and only what makes sense right now. */
export default function Power({ item, large = false }: { item: ServerListItem; large?: boolean }) {
    const { state, permissions, actions, sending, name } = item;
    const word = useStates()(item);
    if (state.kind !== 'ready') return null;
    const busy = sending || (state.kind === 'ready' && word !== state.power);
    const key = (label: string, Icon: typeof Play, act: () => void, tone?: string) => (
        <button type='button' className={large ? 'roost-key' : 'roost-key h-9 px-3'} data-shape={large ? 'square' : undefined} data-tone={tone} disabled={busy} onClick={act} aria-label={`${label} ${name}`}>
            <Icon className={large ? 'size-5' : 'size-4'} aria-hidden />
            {(large || tone === 'go') && label}
        </button>
    );
    if (state.power === 'offline') return permissions.start ? key(t('Start'), Play, () => (actions.start(), ask(item, 'starting')), 'go') : null;
    return (
        <>
            {permissions.restart && key(t('Restart'), RotateCw, () => (actions.restart(), ask(item, 'starting')))}
            {permissions.stop && key(t('Stop'), Square, () => (actions.stop(), ask(item, 'stopping')), 'stop')}
        </>
    );
}
