import type { Block, BoardName } from '../board/blocks';
import type { OwnFiles } from '../drawn';
import type { Spot, Values } from '../look';
import type { Set } from '../rules';
import type { Lists } from './work';

/** What a press on the preview does: pick a part, move blocks and entries, or simply use the panel. */
export type Mode = 'edit' | 'arrange' | 'use';

export interface Entry {
    readonly id: string;
    readonly label: string;
    readonly icon: string | null;
}
export interface Menus {
    readonly main: readonly Entry[];
    readonly area: { readonly area: string; readonly items: readonly Entry[] } | null;
}

/** A part somebody can choose: the one under the mouse, or one around it. */
export interface Part {
    readonly name: string;
    /** From this very one to every one of its kind. */
    readonly targets: readonly { readonly target: string; readonly label: string; readonly count: number }[];
    /** How it looks right now, so the controls start where the part is. */
    readonly now: Set;
    /** The menu is the same on every page; anything else that has no name of its own is meant for its page. */
    readonly everywhere: boolean;
    /** Its words, when they can be changed. */
    readonly says: string | null;
    /** The name of its icon when it has exactly one, "" when nobody knows it. */
    readonly icon: string | null;
    /** The entry of a menu it is: "server:files". */
    readonly entry: string | null;
    readonly gone: Gone | null;
    /** The page itself and the whole panel: nobody would find their way back. */
    readonly stays: boolean;
}
/** What to take away when a part is removed. */
export type Gone = { readonly target: string } | { readonly entry: string } | { readonly board: BoardName; readonly block: string };
export type Key = 'undo' | 'redo' | 'save' | 'close' | 'remove' | 'left' | 'right' | 'up' | 'down' | 'before' | 'after';

export type ToPreview =
    | { kind: 'show'; draft: Values; saved: Values; lists: Lists; files: OwnFiles; mode: Mode; signin: boolean; targets: readonly string[]; /** Goes up with a change as large as another design, which fades over. */ leap: number; picked: string | null; scheme: 'dark' | 'light' }
    | { kind: 'go'; to: string };
export type FromPreview =
    | { kind: 'ready' }
    | { kind: 'page'; path: string; page: string; menus: Menus }
    /** The page came to rest, and these changes found no part on it. */
    | { kind: 'seen'; page: string; phone: boolean; missing: readonly string[] }
    | { kind: 'parts'; parts: readonly Part[]; at: number; /** With Shift: beside the ones that are chosen. */ more: boolean }
    /** How far the chosen parts were pulled since `id` began, and how large the first one is now. */
    | { kind: 'pull'; id: number; x: number; y: number; width?: number; height?: number }
    | { kind: 'on'; board: BoardName | null; picked: string | null }
    | { kind: 'board'; name: BoardName; blocks: readonly Block[] }
    | { kind: 'order'; area: string; ids: readonly string[] }
    | { kind: 'spot'; piece: 'form' | 'words'; spot: Spot }
    | { kind: 'key'; key: Key; far: boolean };

export function tell(to: Window | null | undefined, message: ToPreview | FromPreview): void {
    to?.postMessage({ roost: message }, location.origin);
}
/** Only pages of this panel are heard. */
export function hear<T extends ToPreview | FromPreview>(listener: (message: T, from: MessageEventSource | null) => void): () => void {
    const hearing = (event: MessageEvent) => {
        if (event.origin === location.origin && event.data?.roost) listener(event.data.roost as T, event.source);
    };
    addEventListener('message', hearing);
    return () => removeEventListener('message', hearing);
}

const typing = 'input:not([type="range"], [type="radio"], [type="checkbox"], [type="color"], [type="file"]), textarea, select, [contenteditable]';
const arrows: Record<string, Key> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
/** The keys of the studio. They count in the preview too. `chosen`: whether a part is chosen that they can mean. */
export function studioKey(event: KeyboardEvent, chosen: boolean): Key | null {
    const at = event.target instanceof Element ? event.target : null;
    if (event.key === 'Escape' && !at?.closest('[role="dialog"],[role="menu"],[role="listbox"]')) return 'close';
    const field = at?.closest(typing);
    if (!event.ctrlKey && !event.metaKey) {
        if (field || event.altKey || at?.closest('[role="dialog"],[role="menu"]')) return null;
        if (event.key.toLowerCase() === 'b') return 'before';
        if (!chosen) return null;
        if (event.key === 'Delete' || event.key === 'Backspace') return 'remove';
        // Sliders and choices need the arrows themselves, and so do blocks while they are arranged.
        return at?.closest('input, [data-id] > .roost-grab') ? null : (arrows[event.key] ?? null);
    }
    const key = event.key.toLowerCase();
    if (key === 's') return 'save';
    // In a field the browser takes back what was typed.
    if (field) return null;
    if (key === 'y' || (key === 'z' && event.shiftKey)) return 'redo';
    return key === 'z' ? 'undo' : null;
}
