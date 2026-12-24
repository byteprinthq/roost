import type { ServerListItem } from '@pterodactyl/sdk/theme';
import type { Block, BoardName } from '../board/blocks';
import { shared } from './shared';

export { shared };

/** Opens the panel's own search, once its button is on the page. */
export const search = shared<(() => void) | null>(null);
/** Whether the studio lies over the page. */
export const designer = shared(false);

/** What the designer lends the pages while somebody arranges them. Null the rest of the time. */
export interface Arranger {
    /** Blocks of pages can be moved too, not only entries of the menu. */
    readonly blocks: boolean;
    readonly setBoard: (name: BoardName, blocks: readonly Block[]) => void;
    readonly setOrder: (area: string, ids: readonly string[]) => void;
}
export const arranger = shared<Arranger | null>(null);
/** The board on the page right now, and the block somebody picked on it. */
export const board = shared<BoardName | null>(null);
export const picked = shared<string | null>(null);

export type WindowKind = 'console' | 'numbers' | 'files' | 'databases' | 'backups' | 'schedules' | 'people' | 'startup';
/** The open windows, the one on top last. */
export const windows = shared<readonly WindowKind[]>([]);
export const openWindow = (kind: WindowKind) => windows.set([...windows.get().filter((one) => one !== kind), kind]);
export const closeWindow = (kind: WindowKind) => windows.set(windows.get().filter((one) => one !== kind));

/** A page opened as a window of the browser shows no menu. */
export const POPUP = 'roost-popup';
export const isPopup = () => window.name.startsWith(POPUP);

/** What the list of servers shows, for blocks that count them. */
export const totals = shared<{ readonly servers: number; readonly items: readonly ServerListItem[] } | null>(null);
/** Where the menu of a server keeps room for extensions. The frame of the server fills it, because only there they hear the server. */
export const serverPlaces = { before: shared<HTMLElement | null>(null), after: shared<HTMLElement | null>(null) };
/** The server whose pages are open, with its limits: MiB, and percent of one core. */
export const serverHere = shared<{ readonly uuid: string; readonly cpu: number; readonly memory: number; readonly disk: number } | null>(null);
