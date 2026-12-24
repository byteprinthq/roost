import { PanelLink, cn } from '@pterodactyl/sdk';
import { Slot, type ServerListItem } from '@pterodactyl/sdk/theme';
import { useLook } from '../../look';
import Power from '../../shell/Power';
import { dot } from '../../shell/dot';
import { useFacts } from '../../shell/facts';
import { useStates } from '../../shell/stateOf';
import Fact from '../../shell/Fact';
import { ServerWorld } from '../../world/World';
import { IntoFolder } from './Folders';
import { t } from '../../lang';

const words: Record<string, string> = { running: t('Running'), offline: t('Off'), starting: t('Starting'), stopping: t('Stopping'), checking: t('Checking') };

/** Servers as short lines without pictures. */
export default function Lines({ items }: { items: readonly ServerListItem[] }) {
    const { listColumns } = useLook();
    return (
        <ul className='roost-lines grid gap-x-(--roost-gap,1.4rem) gap-y-2.5' style={{ '--n': listColumns } as React.CSSProperties}>
            {items.map((item) => (
                <Line key={item.uuid} item={item} />
            ))}
        </ul>
    );
}

function Line({ item }: { item: ServerListItem }) {
    const look = useLook();
    const word = useStates()(item);
    const facts = useFacts(item);
    return (
        <li data-glide={item.uuid} data-id={item.identifier} className='roost-box roost-strip relative flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5'>
            <Slot name='dashboard.serverRow.before' data={item.server} />
            <span className={cn('size-2.5 shrink-0 rounded-[3px]', dot(word))} role='img' aria-label={words[word] ?? word} title={words[word] ?? word} />
            <span className='min-w-0 flex-[1_1_9rem]'>
                <PanelLink dir='auto' destination={{ to: '/server/$id', params: { id: item.identifier } }} className='roost-row-link block truncate font-bold text-foreground no-underline'>
                    {item.name}
                </PanelLink>
                {look.showAddress && <span className='block truncate text-xs text-muted-foreground tabular-nums'>{item.address ?? t('No address')}</span>}
                {look.showNode && <span className='block truncate text-xs text-muted-foreground'>{item.server.attributes.node}</span>}
                {look.showDescription && item.description && <span dir='auto' className='block truncate text-xs text-muted-foreground'>{item.description}</span>}
            </span>
            <Slot name='dashboard.serverRow.name.after' data={item.server} />
            {facts.length > 0 && (
                <span className='flex min-w-0 flex-[2_1_14rem] gap-4 *:flex-1'>
                    {facts.map((fact) => (
                        <Fact key={fact.id} fact={fact} server={item.uuid} />
                    ))}
                </span>
            )}
            <Slot name='dashboard.serverRow.metrics.after' data={item.server} />
            <span className='relative flex gap-2 empty:hidden'>
                <Power item={item} />
                <IntoFolder item={item} />
            </span>
            <Slot name='dashboard.serverRow.after' data={item.server} />
        </li>
    );
}

/** The names beside the large server. A press shows it, the arrow keys walk. */
export function Names({ items, chosen, choose }: { items: readonly ServerListItem[]; chosen: string | undefined; choose: (uuid: string) => void }) {
    const look = useLook();
    const wordOf = useStates();
    return (
        <ul className='space-y-1.5'>
            {items.map((item) => (
                <li key={item.uuid} data-glide={item.uuid}>
                    <button
                        type='button'
                        aria-pressed={item.uuid === chosen}
                        onClick={() => choose(item.uuid)}
                        onKeyDown={(event) => {
                            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
                            if (!step) return;
                            event.preventDefault();
                            const all = [...event.currentTarget.closest('.roost-split-list')!.querySelectorAll<HTMLElement>('.roost-pick')];
                            const next = all[all.indexOf(event.currentTarget) + step];
                            next?.focus();
                            next?.click();
                        }}
                        className={cn('roost-pick roost-press flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl border-2 px-2.5 py-2 text-start transition-[border-color,background-color,scale]', item.uuid === chosen ? 'border-ring bg-card' : 'border-transparent hover:bg-card')}
                    >
                        {look.rowPicture && (
                            <span className='h-10 w-14 shrink-0 overflow-hidden rounded-md'>
                                <ServerWorld server={item.server} state={wordOf(item)} width={560} />
                            </span>
                        )}
                        <span className='min-w-0 flex-1'>
                            <span dir='auto' className='block truncate text-sm font-bold'>{item.name}</span>
                            {look.showAddress && <span className='block truncate text-xs text-muted-foreground tabular-nums'>{item.address ?? t('No address')}</span>}
                        </span>
                        <span className={cn('size-2.5 shrink-0 rounded-[3px]', dot(wordOf(item)))} role='img' aria-label={words[wordOf(item)] ?? wordOf(item)} />
                    </button>
                </li>
            ))}
        </ul>
    );
}
