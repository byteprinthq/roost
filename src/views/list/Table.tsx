import { soon } from '../../ahead';
import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { PanelLink, cn } from '@pterodactyl/sdk';
import { Slot, type ServerListItem } from '@pterodactyl/sdk/theme';
import { useLook } from '../../look';
import Meter, { Ring } from '../../shell/Meter';
import Power from '../../shell/Power';
import State from '../../shell/StateSign';
import { useFacts, type Fact } from '../../shell/facts';
import { useGlide } from '../../shell/glide';
import { useKept } from '../../shell/kept';
import { useStates } from '../../shell/stateOf';
import { ServerWorld } from '../../world/World';
import { IntoFolder } from './Folders';
import { t } from '../../lang';

type Numbers = Readonly<Record<string, Fact>>;

/** Every server in one line. Press the head of a column to sort by it, press again to turn it round. */
export default function Table({ items }: { items: readonly ServerListItem[] }) {
    const look = useLook();
    const wordOf = useStates();
    const [kept, setKept] = useKept('sort');
    const [by, down] = [kept?.replace('-', '') ?? '', kept?.startsWith('-') ?? false];
    const [numbers, setNumbers] = useState<Readonly<Record<string, Numbers>>>({});
    const body = useRef<HTMLTableSectionElement>(null);

    const heads = [
        ['name', t('Server'), ''],
        ['state', t('State'), ''],
        look.showCpu && ['cpu', 'CPU', ''],
        look.showMemory && ['memory', t('Memory'), 'max-sm:hidden'],
        look.showDisk && ['disk', t('Disk'), 'max-md:hidden'],
        look.showNetwork && ['network', t('Traffic'), 'max-md:hidden'],
        look.showUptime && ['uptime', t('Running for'), 'max-md:hidden'],
        look.showNode && ['node', t('Machine'), 'max-lg:hidden'],
    ].filter((one): one is [string, string, string] => Boolean(one));
    const worth = (item: ServerListItem): string | number =>
        by === 'name' ? item.name.toLowerCase() : by === 'state' ? wordOf(item) : by === 'node' ? item.server.attributes.node : (numbers[item.uuid]?.[by]?.value ?? -1);
    const list = heads.some(([id]) => id === by)
        ? [...items].sort((a, b) => {
              const [x, y] = [worth(a), worth(b)];
              return (typeof x === 'string' ? x.localeCompare(String(y)) : x - Number(y)) * (down ? -1 : 1);
          })
        : items;
    useGlide(body, list.map((one) => one.uuid).join());
    // Numbers start with the largest, words with A.
    const sort = (id: string) => {
        const words = ['name', 'state', 'node'].includes(id);
        const first = words ? id : `-${id}`;
        setKept(by !== id ? first : kept === first ? (words ? `-${id}` : id) : null);
    };

    return (
        <div className='roost-box roost-table overflow-hidden'>
            <table className='w-full border-collapse text-sm'>
                <thead>
                    <tr className='border-b border-border text-start text-muted-foreground'>
                        {heads.map(([id, label, hide]) => (
                            <th key={id} scope='col' aria-sort={by === id ? (down ? 'descending' : 'ascending') : undefined} className={cn('p-0 text-start font-medium', hide)}>
                                <button type='button' onClick={() => sort(id)} className={cn('roost-press inline-flex h-10 cursor-pointer items-center gap-1 px-3 transition-[color,scale] hover:text-foreground', by === id && 'text-foreground')}>
                                    {label}
                                    {by === id && (down ? <ArrowDown className='size-3.5' aria-hidden /> : <ArrowUp className='size-3.5' aria-hidden />)}
                                </button>
                            </th>
                        ))}
                        <th scope='col' className='max-sm:hidden'>
                            <span className='sr-only'>{t('Start and stop')}</span>
                        </th>
                    </tr>
                </thead>
                <tbody ref={body}>
                    {list.map((item) => (
                        <Row key={item.uuid} item={item} heads={heads} word={wordOf(item)} tell={(facts) => setNumbers((all) => ({ ...all, [item.uuid]: facts }))} />
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Row({ item, heads, word, tell }: { item: ServerListItem; heads: readonly [string, string, string][]; word: string; tell: (facts: Numbers) => void }) {
    const look = useLook();
    const facts = Object.fromEntries(useFacts(item).map((one) => [one.id, one]));
    // What this line knows is what the table sorts by.
    const key = Object.values(facts).map((one) => one.value).join();
    const told = useRef('-');
    if (told.current !== key) {
        told.current = key;
        queueMicrotask(() => tell(facts));
    }
    const cell = (id: string) => {
        if (id === 'state') return <State state={word} className='bg-transparent! px-0!' />;
        if (id === 'node') return <span className='text-muted-foreground'>{item.server.attributes.node}</span>;
        const fact = facts[id];
        if (!fact) return <span className='text-muted-foreground'>–</span>;
        const { metric } = fact;
        const ring = look.meters === 'ring' && metric;
        return (
            <span className={cn('block min-w-20', ring ? 'flex items-center gap-2' : 'space-y-1')}>
                {ring && <Ring label={fact.label} metric={metric} size={30} />}
                <span className='block truncate font-medium tabular-nums'><bdi>{fact.text}</bdi></span>
                {metric && !ring && <Meter label={fact.label} metric={metric} name={`${item.uuid}:${id}`} />}
            </span>
        );
    };

    return (
        <tr data-glide={item.uuid} data-id={item.identifier} className='roost-line-of relative border-t border-border transition-colors first:border-t-0 hover:bg-popover/60'>
            {heads.map(([id, , hide]) => (
                <td key={id} className={cn('px-3 py-2 align-middle', id === 'name' && 'w-full max-w-0 min-w-32', hide)}>
                    {id === 'name' ? (
                        <span className='flex items-center gap-3'>
                            {look.rowPicture && (
                                <span className='h-9 w-14 shrink-0 overflow-hidden rounded-md max-sm:hidden'>
                                    <ServerWorld server={item.server} state={word} width={560} />
                                </span>
                            )}
                            <span className='min-w-0 flex-1'>
                                <Slot name='dashboard.serverRow.before' data={item.server} />
                                <PanelLink {...soon} dir='auto' destination={{ to: '/server/$id', params: { id: item.identifier } }} className='roost-row-link block truncate font-bold text-foreground no-underline'>
                                    {item.name}
                                </PanelLink>
                                {look.showAddress && <span className='block truncate text-xs text-muted-foreground tabular-nums'>{item.address ?? t('No address')}</span>}
                                {look.showDescription && item.description && <span dir='auto' className='block truncate text-xs text-muted-foreground'>{item.description}</span>}
                            </span>
                            <Slot name='dashboard.serverRow.name.after' data={item.server} />
                        </span>
                    ) : (
                        cell(id)
                    )}
                </td>
            ))}
            <td className='relative py-2 pe-3 max-sm:hidden'>
                <span className='flex justify-end gap-2'>
                    <Slot name='dashboard.serverRow.metrics.after' data={item.server} />
                    <Power item={item} />
                    <IntoFolder item={item} />
                    <Slot name='dashboard.serverRow.after' data={item.server} />
                </span>
            </td>
        </tr>
    );
}
