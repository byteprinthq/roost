import { useKept } from '../shell/kept';

const list = (value: string | null): string[] => (value ? value.split(',').filter(Boolean) : []);

/** Who is signed in. The frame around the page writes it down before it draws anything in it; it never changes while the page is open. */
export const person = { uuid: '', rootAdmin: false };

/** Lists each person has at this browser: "server:files" and the like. */
function useList(name: string): [readonly string[], (next: readonly string[]) => void] {
    const [value, keep] = useKept(`${name}:${person.uuid.slice(0, 8)}`);
    return [list(value), (next) => keep(next.length ? next.join(',') : null)];
}

export const useStars = () => useList('stars');
/** Groups of the menu somebody left open. */
export const useFolds = () => useList('folds');
/** The pages somebody opened, the last one first. */
export const useUsed = () => useList('used');
/** The small row in the menu. A page keeps its place in it, so nothing moves under the hand; a new one takes the place of the one not used for longest. */
export const useRow = () => useList('row');

export { ROW, inRow, used } from './row';
