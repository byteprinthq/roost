import { useSyncExternalStore } from 'react';
import { groupOf, kinds, limits, shows, type Block, type Boards } from './board/blocks';
import { iconName } from './drawn';
import { goodPage, readRules, type Rule } from './rules';
import { readWords, type Said } from './said';
import { scenes, type Scene } from './world/draw';

export interface Alert {
    readonly id: string;
    readonly kind: 'info' | 'success' | 'warning' | 'danger';
    readonly title: string | null;
    readonly text: string | null;
    readonly place: 'everywhere' | 'servers' | 'signin';
    readonly closable: boolean;
    readonly from: string | null;
    readonly until: string | null;
}
export interface Link {
    readonly label: string;
    readonly url: string;
    readonly icon: string | null;
    readonly place: 'menu' | 'top' | 'signin';
}
/** Servers with this word in their name, game or id get this world, or this picture. */
export interface WorldRule {
    readonly match: string;
    readonly scene: Scene;
    readonly picture: string | null;
}
/** Servers with one of these words in their name, game or id lie in this folder of the list. */
export interface Folder {
    readonly id: string;
    readonly name: string;
    readonly icon: string | null;
    /** Words with commas between them. */
    readonly match: string;
}
export interface Content {
    readonly alerts: readonly Alert[];
    readonly links: readonly Link[];
    /** Icons the owner chose, by menu entry: "server:files" is "folder-tree". */
    readonly icons: Readonly<Record<string, string>>;
    readonly worlds: readonly WorldRule[];
    /** What stands where on the pages made of blocks. An empty one is as Roost brings it. */
    readonly boards: Boards;
    /** The order of a menu by the ids of its entries: "main", "server", "account", "admin". */
    readonly order: Readonly<Record<string, readonly string[]>>;
    /** Entries that are left out of a menu: "server:users". Their pages stay. */
    readonly hidden: readonly string[];
    /** What the owner changed about single parts of the panel. */
    readonly rules: readonly Rule[];
    /** The owner's own words for parts of the panel. */
    readonly words: readonly Said[];
    readonly folders: readonly Folder[];
}

export const EMPTY: Content = { alerts: [], links: [], icons: {}, worlds: [], boards: { home: [], server: [] }, order: {}, hidden: [], rules: [], words: [], folders: [] };
const listeners = new Set<() => void>();
let content = EMPTY;

/** Only addresses that lead somewhere. Never javascript: and the like. */
export const goodUrl = (url: string): boolean => /^(?:https?:\/\/\S+|mailto:\S+|\/(?![/\\])\S*)$/i.test(url);
/** An address, or one of the owner's uploaded pictures: "shot:03". */
export const goodPicture = (url: string): boolean => /^shot:\d\d$/.test(url) || (goodUrl(url) && !/^mailto:/i.test(url));

type Raw = Record<string, unknown>;
export const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);
const maybe = (value: unknown, good: (value: string) => boolean) => value === null || value === undefined || (typeof value === 'string' && good(value));
const between = (value: unknown, [min, max]: readonly [number, number]) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
export const isIcon = iconName;
export function goodZone(zone: string): boolean {
    try {
        return zone.length <= 64 && Boolean(new Intl.DateTimeFormat('en', { timeZone: zone }));
    } catch {
        return false;
    }
}
/** The same rules as php/Content.php. */
export const goodBlock = (b: Raw, board: string): boolean =>
    typeof b.id === 'string' && /^[a-z0-9]{4,24}$/.test(b.id) && typeof b.kind === 'string' && Object.hasOwn(kinds, b.kind) &&
    (kinds[b.kind as keyof typeof kinds].on as readonly string[]).includes(groupOf(board)) && between(b.w, limits.w) && (b.h === 0 || between(b.h, limits.h)) &&
    maybe(b.title, (v) => v.length <= 80) && maybe(b.text, (v) => v.length <= 2000) && maybe(b.picture, (v) => v.length <= 500 && goodPicture(v)) &&
    maybe(b.scene, (v) => Object.hasOwn(scenes, v)) && maybe(b.url, (v) => v.length <= 500 && goodUrl(v)) && maybe(b.icon, isIcon) &&
    maybe(b.shows, (v) => Object.hasOwn(shows, v)) && maybe(b.zone, goodZone);
export function readBoards(value: unknown): Boards {
    const all = isObject(value) ? value : {};
    const one = (name: string) => {
        const list = (Array.isArray(all[name]) ? (all[name] as unknown[]) : []).filter((b): b is Raw => isObject(b) && goodBlock(b, name)).slice(0, limits.blocks) as unknown as Block[];
        return list.filter((b, at) => list.findIndex((other) => other.id === b.id) === at);
    };
    const names = Object.keys(all).filter((name) => goodPage(name) && name !== 'home' && name !== 'server').slice(0, 38);
    return Object.fromEntries(['home', 'server', ...names].map((name) => [name, one(name)])) as unknown as Boards;
}
const id = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9._/-]{1,80}$/.test(value);
export const readOrder = (value: unknown): Record<string, string[]> =>
    Object.fromEntries(Object.entries(isObject(value) ? value : {}).flatMap(([area, ids]) => (['main', 'server', 'account', 'admin'].includes(area) && Array.isArray(ids) ? [[area, [...new Set(ids.filter(id))].slice(0, 80)]] : [])));
export const readHidden = (value: unknown): string[] => (Array.isArray(value) ? value.filter((one): one is string => typeof one === 'string' && /^[a-z]+:[A-Za-z0-9._/-]{1,80}$/.test(one)).slice(0, 80) : []);

export const readFolders = (value: unknown): Folder[] =>
    (Array.isArray(value) ? value.filter(isObject) : [])
        .filter((f) => typeof f.id === 'string' && /^[a-z0-9]{4,24}$/.test(f.id) && typeof f.name === 'string' && f.name !== '' && f.name.length <= 40 && maybe(f.icon, isIcon) && typeof f.match === 'string' && f.match !== '' && f.match.length <= 300)
        .slice(0, 30)
        .map((f) => ({ id: f.id, name: f.name, icon: f.icon ?? null, match: f.match }) as Folder)
        .filter((f, at, list) => list.findIndex((other) => other.id === f.id) === at);

/** Items as the owner ordered them. New ones, such as those of a new extension, come last. */
export function arranged<T extends { readonly id: string }>(items: readonly T[], order: readonly string[] | undefined): T[] {
    if (!order?.length) return [...items];
    const place = (item: T) => (order.includes(item.id) ? order.indexOf(item.id) : order.length);
    return [...items].sort((a, b) => place(a) - place(b));
}

function read(value: unknown): Content {
    const { alerts, links, icons, worlds, boards, order, hidden, rules, words, folders } = (value ?? {}) as Partial<Content>;
    return {
        alerts: Array.isArray(alerts) ? alerts : [],
        links: (Array.isArray(links) ? (links as Link[]) : []).filter((link) => goodUrl(String(link.url))),
        // PHP writes an empty list for "no icons".
        icons: icons && !Array.isArray(icons) ? icons : {},
        worlds: (Array.isArray(worlds) ? (worlds as WorldRule[]) : [])
            .filter((rule) => typeof rule.match === 'string' && Object.hasOwn(scenes, rule.scene))
            .map((rule) => ({ ...rule, picture: rule.picture && goodPicture(rule.picture) ? rule.picture : null })),
        boards: readBoards(boards),
        order: readOrder(order),
        hidden: readHidden(hidden),
        rules: readRules(rules),
        words: readWords(words),
        folders: readFolders(folders),
    };
}

export function setContent(...parts: unknown[]): void {
    const all = parts.map(read);
    content = {
        alerts: all.flatMap((part) => part.alerts),
        links: all.flatMap((part) => part.links),
        icons: Object.assign({}, ...all.map((part) => part.icons)),
        worlds: all.flatMap((part) => part.worlds),
        boards: all.map((part) => part.boards).reduce((one, next) => ({ ...next, ...one, home: [...one.home, ...next.home], server: [...one.server, ...next.server] })),
        order: Object.assign({}, ...all.map((part) => part.order)),
        hidden: all.flatMap((part) => part.hidden),
        // The first part is for people who are signed in and has every rule; the page for everybody else only gets the second.
        rules: all.find((part) => part.rules.length)?.rules ?? [],
        words: all.find((part) => part.words.length)?.words ?? [],
        folders: all.flatMap((part) => part.folders),
    };
    listeners.forEach((listener) => listener());
}

/** Where the lists somebody is working on are kept for this tab. */
export const LISTS = 'roost:lists';
export const getContent = (): Content => content;

export const watchContent = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
};

export const useContent = (): Content => useSyncExternalStore(watchContent, () => content);
