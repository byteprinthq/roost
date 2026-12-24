import { cn } from '@pterodactyl/sdk';
import { useLook } from '../look';
import Meter, { Ring } from './Meter';
import type { Fact as One } from './facts';

/** A number of a server with its name, and how full it is. */
export default function Fact({ fact, server, large = false, className }: { fact: One; server: string; large?: boolean; className?: string }) {
    const { meters } = useLook();
    const { metric, label, text } = fact;
    const ring = meters === 'ring' && metric && metric.limit > 0;
    return (
        <div data-id={fact.id} className={cn('roost-fact min-w-0', ring ? 'flex items-center gap-2.5' : 'space-y-1', large ? 'text-sm' : 'text-xs', className)}>
            {ring && <Ring label={label} metric={metric} size={large ? 48 : 38} />}
            <div className='min-w-0'>
                <p className={cn('truncate font-medium tabular-nums', large && 'text-base')}><bdi>{text}</bdi></p>
                <p className='truncate text-muted-foreground'>{label}</p>
            </div>
            {metric && !ring && <Meter label={label} metric={metric} name={`${server}:${fact.id}`} />}
        </div>
    );
}
