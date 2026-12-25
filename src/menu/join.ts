import { slots, type Slot } from './places';

/** A page of the row, or a part of one. */
export interface Step<T, P> {
    readonly page: T;
    readonly name: string;
    readonly part?: P;
}
/**
 * The parts of the game's own tools stand among the other pages of the game, in the same order as these: one row instead of two.
 * `overview` is the name the page of the tools has by itself; another one comes from the owner.
 * Where the owner made an order of his own, they stand together where he put the tools.
 */
export function join<T extends { readonly name: string; readonly label: string; readonly slot: Slot | null }, P extends { readonly name: string; readonly slot: Slot }>(tabs: readonly T[], partsOf: (page: T) => readonly P[], overview = 'Overview'): readonly Step<T, P>[] {
    const at = (slot: Slot | null) => slots.indexOf(slot ?? 'more');
    const usual = tabs.every((one, n) => !n || at(tabs[n - 1]!.slot) <= at(one.slot));
    const steps = tabs.flatMap((page): readonly Step<T, P>[] => {
        const parts = partsOf(page);
        return parts.length ? parts.map((part, n) => ({ page, part, name: !n && page.name !== overview && page.name !== page.label ? page.name : part.name })) : [{ page, name: page.name }];
    });
    const slot = (one: Step<T, P>) => at(one.part?.slot ?? one.page.slot);
    const row = usual ? steps.map((one, n) => [one, n] as const).sort(([a, n], [b, m]) => slot(a) - slot(b) || Number(!a.part) - Number(!b.part) || n - m).map(([one]) => one) : steps;
    // Two tabs of one name: the page takes the name its maker gave it.
    return row.map((one) => (!one.part && row.some((other) => other !== one && other.name === one.name) ? { ...one, name: one.page.label } : one));
}
/** "1.0.10" is not older than "1.0.9". */
export const since = (version: string | undefined, least: string) => {
    const [a, b] = [version ?? '0', least].map((one) => one.split(/[.-]/).map(Number));
    for (let n = 0; n < 3; n++) if ((a![n] || 0) !== (b![n] || 0)) return (a![n] || 0) > (b![n] || 0);
    return true;
};
