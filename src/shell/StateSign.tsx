import { dot } from './dot';
import { t } from '../lang';

const words: Record<string, string> = { running: t('Running'), offline: t('Off'), starting: t('Starting'), stopping: t('Stopping'), checking: t('Checking') };

/** What a server does right now, readable on any picture. */
export default function State({ state, className = '' }: { state: string | null; className?: string }) {
    const word = state ?? 'checking';
    const text = words[word] ?? word.replaceAll('-', ' ').replaceAll('_', ' ');
    return (
        <span className={`roost-plate inline-flex w-fit items-center gap-2 px-2.5 py-1 text-xs font-medium ${className}`}>
            <span className={`size-2 shrink-0 rounded-[2px] ${dot(word)}`} aria-hidden />
            {text[0].toUpperCase() + text.slice(1)}
        </span>
    );
}
