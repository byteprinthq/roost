import { useEffect, useSyncExternalStore } from 'react';

const LONG = 48;
const none: readonly number[] = [];
const kept = new Map<string, readonly number[]>();
const listeners = new Set<() => void>();

/** The last values of a number since this page of the browser was opened. `tick` is new whenever the panel looked again. */
export function useHistory(name: string, value: number, tick: unknown): readonly number[] {
    useEffect(() => {
        // Zero until the panel has heard from the server for the first time.
        if (!value && !kept.has(name)) return;
        kept.set(name, [...(kept.get(name) ?? none), value].slice(-LONG));
        listeners.forEach((listener) => listener());
    }, [name, tick]);
    return useSyncExternalStore(
        (listener) => {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        () => kept.get(name) ?? none
    );
}
