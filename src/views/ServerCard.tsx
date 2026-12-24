import { cn } from '@pterodactyl/sdk';
import { Slot, type ViewProps } from '@pterodactyl/sdk/theme';
import { useLook } from '../look';
import Fact from '../shell/Fact';
import State from '../shell/StateSign';
import { useFacts } from '../shell/facts';
import { useStates } from '../shell/stateOf';
import { ServerWorld } from '../world/World';
import { t } from '../lang';

/** The world of a server, and under it what you need to know before you walk in. */
export default function ServerCard({ model, server, className }: ViewProps<'dashboard.serverCard'>) {
    const look = useLook();
    const rows = look.servers === 'rows';
    const word = useStates()(model);
    const facts = useFacts(model);
    const numbers = facts.length > 0 && (
        <div className={cn('grid grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))] gap-3', rows ? 'flex-1 basis-72' : 'mt-3.5')}>
            {facts.map((fact) => (
                <Fact key={fact.id} fact={fact} server={model.uuid} />
            ))}
        </div>
    );
    const names = (
        <div className='flex min-w-0 flex-1 items-start gap-2'>
            <div className='min-w-0 flex-1'>
                <p dir='auto' className='truncate text-lg leading-tight font-bold'>{model.name}</p>
                {look.showAddress && <p className='mt-1 truncate text-xs text-muted-foreground tabular-nums'>{model.address ?? t('No address')}</p>}
                {look.showNode && <p className='mt-1 truncate text-xs text-muted-foreground'>{server.attributes.node}</p>}
                {look.showDescription && model.description && <p dir='auto' className='mt-1 truncate text-xs text-muted-foreground'>{model.description}</p>}
            </div>
            <Slot name='dashboard.serverRow.name.after' data={server} />
        </div>
    );

    if (rows)
        return (
            <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-3', className)}>
                <span className='h-14 w-24 shrink-0 overflow-hidden rounded-lg'>
                    <ServerWorld server={server} state={word} width={560} />
                </span>
                <span className='flex min-w-0 flex-1 basis-48'>{names}</span>
                <State state={word} className='min-w-24 px-0' />
                {numbers || <span className='flex-1 basis-72 max-md:hidden' />}
            </div>
        );

    if (look.card === 'poster')
        return (
            <div className={cn('roost-scene roost-poster relative flex h-full flex-col justify-end p-2', className)}>
                <ServerWorld server={server} state={word} width={400} className='absolute inset-0' />
                <State state={word} className='absolute start-3 top-3' />
                <div className='roost-plate relative px-3.5 pt-3 pb-3.5'>
                    {names}
                    {numbers}
                </div>
            </div>
        );

    return (
        <div className={cn('flex h-full flex-col', className)}>
            <div className='roost-scene relative aspect-[16/10] min-h-32 flex-1'>
                <ServerWorld server={server} state={word} className='absolute inset-0' />
                <State state={word} className='absolute start-3 top-3' />
            </div>
            <div className='px-4 pt-3.5 pb-4'>
                {names}
                {numbers}
                {!numbers && !look.showDescription && model.description && <p dir='auto' className='mt-2 truncate text-sm text-muted-foreground'>{model.description}</p>}
            </div>
        </div>
    );
}
