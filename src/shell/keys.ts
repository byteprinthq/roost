import { useEffect, useRef } from 'react';
import type { PanelDestination } from '@pterodactyl/sdk';
import type { AppLayoutModel, NavItem } from '@pterodactyl/sdk/theme';
import { areaItems } from '../menu/entries';
import { NONE, inList, plansOf } from '../menu/plans';

export interface Way {
    readonly letter: string;
    readonly label: string;
    readonly destination: PanelDestination;
}

const HOME = { dashboard: 'h', admin: 'p', account: 'm' };
/** Letters people know from the name of the page. Everything else gets the first letter that is free. */
const KNOWN: Record<string, string> = { index: 'c', files: 'f', databases: 'd', schedules: 's', users: 'u', backups: 'b', network: 'n', startup: 't', settings: 'e', activity: 'a' };

/** Where "g" and a letter lead from here. */
export function ways({ links, area }: Pick<AppLayoutModel, 'links' | 'area'>): Way[] {
    const taken = new Set<string>();
    const list: Way[] = links.map(({ id, label, destination }) => {
        taken.add(HOME[id]);
        return { letter: HOME[id], label, destination };
    });
    if (area.kind === 'dashboard') return list;
    const items = inList(areaItems(area), area.kind === 'server' ? plansOf(area.server) : NONE);
    const known = (item: NavItem) => (area.kind === 'server' ? KNOWN[item.id] : undefined);
    items.forEach((item) => known(item) && taken.add(known(item)!));
    for (const item of items) {
        const letter = known(item) ?? [...item.label.toLowerCase(), ...'abcdefghijklmnopqrstuvwxyz'].find((one) => /[a-z]/.test(one) && !taken.has(one));
        if (!letter) break;
        taken.add(letter);
        list.push({ letter, label: item.name ?? item.label, destination: item.destination });
    }
    return list;
}

/** The console takes the focus when it opens, but nobody writes in it: commands have their own line. */
const busy = (target: EventTarget | null) =>
    (target instanceof HTMLElement && target.inputMode !== 'none' && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], .cm-editor') !== null)) ||
    document.querySelector('[role="dialog"][data-open], [role="alertdialog"], [role="menu"]') !== null;

/** Single keys and "g" with a letter. Never while somebody types, and never with Ctrl, Alt or Cmd. */
export function useKeys(on: boolean, keys: Readonly<Record<string, () => void>>, go: (letter: string) => boolean): void {
    const latest = useRef({ keys, go });
    useEffect(() => {
        latest.current = { keys, go };
    });
    useEffect(() => {
        if (!on) return;
        // Before the console, which keeps every key it gets.
        let since = 0;
        const press = (event: KeyboardEvent) => {
            if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || busy(event.target)) return;
            const key = event.key.toLowerCase();
            if (since && Date.now() - since < 1500) {
                since = 0;
                if (latest.current.go(key)) event.preventDefault();
                return;
            }
            if (key === 'g') {
                since = Date.now();
                return;
            }
            since = 0;
            if (Object.hasOwn(latest.current.keys, key)) {
                event.preventDefault();
                latest.current.keys[key]();
            }
        };
        addEventListener('keydown', press, true);
        return () => removeEventListener('keydown', press, true);
    }, [on]);
}
