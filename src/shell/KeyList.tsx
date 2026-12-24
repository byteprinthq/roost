import { Dialog } from '@pterodactyl/sdk';
import type { Way } from './keys';
import { t } from '../lang';

function Row({ keys, label }: { keys: string[]; label: string }) {
    return (
        <li className='flex items-center justify-between gap-4 py-1.5 text-sm'>
            <span className='min-w-0 truncate'>{label}</span>
            <span className='flex shrink-0 gap-1'>
                {keys.map((key) => (
                    <kbd key={key} className='min-w-6 rounded-sm border border-border bg-popover px-1.5 py-0.5 text-center font-mono text-xs text-foreground'>
                        {key}
                    </kbd>
                ))}
            </span>
        </li>
    );
}

export default function KeyList({ open, onClose, ways, others }: { open: boolean; onClose: () => void; ways: readonly Way[]; others: readonly (readonly [string, string])[] }) {
    return (
        <Dialog open={open} onClose={onClose} title={t('Keyboard shortcuts')} description={t('They rest while you type in a field.')}>
            <div className='grid gap-x-10 gap-y-4 sm:grid-cols-2'>
                <ul>
                    {ways.map(({ letter, label }) => (
                        <Row key={letter} keys={['G', letter.toUpperCase()]} label={label} />
                    ))}
                </ul>
                <ul>
                    {others.map(([key, label]) => (
                        <Row key={key} keys={[key]} label={label} />
                    ))}
                </ul>
            </div>
        </Dialog>
    );
}
