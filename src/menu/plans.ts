import { iconName } from '../drawn';
import { slots, type Said, type Slot } from './places';

/** What the owner said in the extension Plans about one server, for the person who looks at it. See docs/for-extensions.md there. */
export interface Plans {
    /** By the id of the extension. */
    readonly said: Readonly<Record<string, Said>>;
    /** Neither in the menu nor in the search. Their pages stay. */
    readonly hidden: readonly string[];
    /** The name of the game. */
    readonly title: string | null;
}
export const NONE: Plans = { said: {}, hidden: [], title: null };

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, long: number) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, long) : undefined);

/** Reads the answer of the panel about a server. Without Plans, or with one that speaks differently, nothing is said. */
export function plansOf(server: unknown): Plans {
    const meta = isRaw(server) && isRaw(server.meta) ? server.meta : {};
    const plans = isRaw(meta.extensions) && isRaw(meta.extensions.plans) ? meta.extensions.plans : {};
    const look = plans.look;
    if (!isRaw(look) || look.v !== 1 || !Array.isArray(look.items)) return NONE;
    const said = look.items.filter(isRaw).flatMap((one, n): [string, Said][] => {
        if (typeof one.id !== 'string') return [];
        const at: Said['at'] = one.place === 'tab' ? { tab: slots.includes(one.tab as Slot) ? (one.tab as Slot) : 'more' } : one.place === 'search' ? { search: true } : one.place === 'entry' ? { entry: true } : undefined;
        const icon = text(one.icon, 60);
        return [[one.id, { at, name: text(one.name, 80), icon: icon && iconName(icon) ? icon : undefined, order: look.sorted === true ? n : undefined }]];
    });
    return { said: Object.fromEntries(said), hidden: Array.isArray(look.hidden) ? look.hidden.filter((one): one is string => typeof one === 'string') : [], title: text(look.title, 80) ?? null };
}

/** The same for a menu that is one list: without what is hidden or only found by the search, with the owner's names and icons, and in the owner's order. `keep`: an order from the studio stands. */
export function inList<T extends { readonly extensionId?: string | null }>(items: readonly T[], { said, hidden }: Plans, keep = false): (T & { readonly name?: string; readonly face?: string })[] {
    const of = (item: T) => (item.extensionId && Object.hasOwn(said, item.extensionId) ? said[item.extensionId] : undefined);
    const left = items.filter((item) => !(item.extensionId && hidden.includes(item.extensionId)) && !(of(item)?.at && 'search' in of(item)!.at!));
    // The pages of the panel itself stay where they are: only the places of those with a number are dealt out anew.
    const sorted = keep ? [] : left.filter((item) => of(item)?.order !== undefined).sort((a, b) => of(a)!.order! - of(b)!.order!);
    return left.map((item) => (!keep && of(item)?.order !== undefined ? sorted.shift()! : item)).map((item) => ({ ...item, name: of(item)?.name, face: of(item)?.icon }));
}
