import { useSyncExternalStore } from 'react';

/** A value several parts of the frame share, without passing it through the pages. */
export function shared<T>(start: T) {
    let value = start;
    const listeners = new Set<() => void>();
    const subscribe = (listener: () => void) => {
        listeners.add(listener);
        return () => void listeners.delete(listener);
    };
    return {
        get: () => value,
        set: (next: T) => {
            value = next;
            listeners.forEach((listener) => listener());
        },
        watch: subscribe,
        use: () => useSyncExternalStore(subscribe, () => value),
    };
}
