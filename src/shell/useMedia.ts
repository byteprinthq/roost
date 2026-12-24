import { useSyncExternalStore } from 'react';

/** Whether the window is wide enough for the menu beside the page. */
export function useWide(): boolean {
    return useSyncExternalStore(
        (listener) => {
            const query = matchMedia('(min-width: 64rem)');
            query.addEventListener('change', listener);
            return () => query.removeEventListener('change', listener);
        },
        () => matchMedia('(min-width: 64rem)').matches
    );
}
