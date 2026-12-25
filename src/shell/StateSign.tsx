import { dot } from './dot';
import { t } from '../lang';

/** Asked for while drawing: this file can be read before the words of the page's language are here. */
export const stateWord = (state: string) => ({ running: t('Running'), offline: t('Off'), starting: t('Starting'), stopping: t('Stopping'), checking: t('Checking') })[state];

/** What a server does right now, readable on any picture. */
export default function State({ state, className = '' }: { state: string | null; className?: string }) {
    const word = state ?? 'checking';
    const text = stateWord(word) ?? word.replaceAll('-', ' ').replaceAll('_', ' ');
    return (
        <span className={`roost-plate inline-flex w-fit items-center gap-2 px-2.5 py-1 text-xs font-medium ${className}`}>
            <span className={`size-2 shrink-0 rounded-[2px] ${dot(word)}`} aria-hidden />
            {text[0].toUpperCase() + text.slice(1)}
        </span>
    );
}
