import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

/** A choice of the person at this browser, such as a narrow menu. Null while they have not chosen. */
export function useKept(name: string): [string | null, (value: string | null) => void] {
    const key = `roost:${name}`;
    const value = useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        () => {
            try {
                return localStorage.getItem(key);
            } catch {
                return null;
            }
        }
    );

    return [
        value,
        (next) => {
            try {
                if (next === null) localStorage.removeItem(key);
                else localStorage.setItem(key, next);
            } catch {
                return;
            }
            listeners.forEach((listener) => listener());
        },
    ];
}
