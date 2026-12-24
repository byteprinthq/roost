import { useSyncExternalStore } from 'react';
import { useThemeSettings, type ThemeSettingValue } from '@pterodactyl/sdk/theme';
import list from '../php/settings.json';
import type { Scene } from './world/draw';

export type Value = ThemeSettingValue;
export type Values = Record<string, Value>;
export interface Setting {
    readonly type: 'color' | 'select' | 'toggle' | 'number' | 'text' | 'image';
    readonly label: string;
    readonly tab: string;
    readonly help?: string;
    readonly default?: string | number | boolean;
    readonly token?: string;
    readonly attribute?: string;
    readonly options?: Readonly<Record<string, string>>;
    readonly min?: number;
    readonly max?: number;
    readonly step?: number;
    readonly unit?: string;
    readonly maxLength?: number;
}

/** The settings as php/settings.json declares them: one list for php/Look.php, the designer and this file. */
export const settings = list as unknown as Readonly<Record<string, Setting>>;

/**
 * The panel shows what is saved. The preview inside the studio is the panel too, but shows the draft.
 * The name of a frame stays while somebody walks from page to page in it.
 */
export const PREVIEW = 'roost-preview';
export const preview = window.parent !== window && window.name.startsWith(PREVIEW);

const KEY = 'roost:draft';
const listeners = new Set<() => void>();
/** What the studio changed and has not saved. Only its preview shows it. */
let draft: Values = {};
/** What was saved since the page was loaded; the page itself still carries the older values. */
let saved: Values = {};
let version = 0;

/** Whether a value is one this setting can hold. The panel checks again when it saves. */
export function fits(setting: Setting, value: unknown): value is Value {
    switch (setting.type) {
        case 'color':
            return typeof value === 'string' && /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
        case 'select':
            return typeof value === 'string' && Object.hasOwn(setting.options ?? {}, value);
        case 'toggle':
            return typeof value === 'boolean';
        case 'number':
            return typeof value === 'number' && value >= (setting.min ?? -Infinity) && value <= (setting.max ?? Infinity);
        case 'text':
            return typeof value === 'string' && value.length <= (setting.maxLength ?? 255);
        default:
            return false;
    }
}

function show(key: string, value: Value | undefined): void {
    const { type, token, attribute, unit = '' } = settings[key];
    const { style } = document.documentElement;
    if (token) {
        const css = type === 'image' ? (value ? `url(${JSON.stringify(value)})` : 'none') : `${value}${unit}`;
        if (value === undefined) style.removeProperty(token);
        else style.setProperty(token, css);
    }
    if (attribute && value !== undefined && value !== null) document.documentElement.setAttribute(attribute, String(value));
}

function changed(): void {
    version++;
    if (!preview) keep();
    listeners.forEach((listener) => listener());
}

/** A draft survives a reload, for this tab only. */
function keep(): void {
    try {
        if (Object.keys(draft).length) sessionStorage.setItem(KEY, JSON.stringify(draft));
        else sessionStorage.removeItem(KEY);
    } catch {
        // Without storage the draft only lives until the page is loaded again.
    }
}

/** Adds values to the draft. */
export function tryOut(values: Values): void {
    draft = { ...draft, ...values };
    changed();
}

/** Back to what is saved, or to an earlier draft. */
export function dropDraft(earlier: Values = {}): void {
    draft = earlier;
    changed();
}

/** In the preview: exactly this draft over what is saved. `loaded` are the values the page came with. */
export function showDraft(next: Values, now: Values, loaded: Values): void {
    saved = now;
    for (const key of new Set([...Object.keys(draft), ...Object.keys(next), ...Object.keys(now)])) show(key, next[key] ?? now[key] ?? loaded[key] ?? settings[key].default);
    draft = next;
    changed();
}
export const getSaved = (): Values => saved;

/** The draft, or an uploaded picture, is what everybody sees from now on. */
export function markSaved(values: Values): void {
    for (const [key, value] of Object.entries(values)) show(key, value);
    saved = { ...saved, ...values };
    draft = Object.fromEntries(Object.entries(draft).filter(([key]) => !(key in values)));
    changed();
}

/** Takes up the draft of this tab. The preview shows it at once, before the studio says a word. */
export function restoreDraft(): void {
    try {
        const kept: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
        const good = Object.entries(kept as Values).filter(([key, value]) => settings[key] && fits(settings[key], value));
        if (preview) for (const [key, value] of good) show(key, value);
        if (good.length) tryOut(Object.fromEntries(good));
    } catch {
        // A draft nobody can read is no draft.
    }
}

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
};

/** Top, middle, bottom, then left, centre, right. */
export type Spot = `${'t' | 'm' | 'b'}${'l' | 'c' | 'r'}`;
/** Where a picture is: a web address as it stands, "shot:03" from the uploaded ones. */
export const pictureOf = (look: Values, picture: string | null | undefined): string | null => (/^shot:\d\d$/.test(picture ?? '') ? ((look[(picture as string).replace(':', '')] as string | null) ?? null) : picture || null);

export interface Look extends Values {
    menu: 'rail' | 'tiles' | 'stack' | 'wide' | 'top';
    focus: boolean;
    motion: 'calm' | 'lively' | 'none';
    servers: 'tiles' | 'rows' | 'split' | 'table' | 'list';
    meters: 'blocks' | 'bar' | 'ring' | 'line' | 'none';
    amounts: 'used' | 'of' | 'share';
    showAddress: boolean;
    showCpu: boolean;
    showMemory: boolean;
    showDisk: boolean;
    showNetwork: boolean;
    showUptime: boolean;
    showNode: boolean;
    showDescription: boolean;
    rowPicture: boolean;
    listColumns: number;
    folders: 'none' | 'owner' | 'person';
    consoleFont: string;
    card: 'under' | 'poster';
    head: 'plate' | 'bar' | 'slim';
    stage: boolean;
    night: boolean;
    files: 'list' | 'grid';
    signin: 'side' | 'middle';
    signinWorld: Scene;
    signinPicture: string | null;
    signinForm: Spot;
    signinWords: Spot | 'form' | 'none';
    signinFace: 'box' | 'bare';
    signinPlate: boolean;
    signinMood: 'day' | 'dawn' | 'night';
    signinHello: string;
    signinButton: string;
    signinTitle: string;
    signinText: string;
    footer: string;
    windows: boolean;
    shortcuts: boolean;
}

/** Every setting with the value that counts now: saved a moment ago, or as the page came. With the draft in the preview and for the studio's controls. */
export function useLook(design = preview): Look {
    const loaded = useThemeSettings<Values>();
    useSyncExternalStore(subscribe, () => version);
    return lookOf(loaded, design);
}
const defaults = Object.fromEntries(Object.entries(settings).map(([key, { default: value }]) => [key, value ?? null]));
/** Put together once for all parts of the page that ask: a list of servers asks some thousand times. */
const made: Partial<Record<'page' | 'draft', { loaded: Values; version: number; look: Look }>> = {};
function lookOf(loaded: Values, design: boolean): Look {
    const last = made[design ? 'draft' : 'page'];
    if (last?.loaded === loaded && last.version === version) return last.look;
    const known = Object.fromEntries(Object.entries(loaded).filter(([, value]) => value !== undefined && value !== null));
    const look = { ...defaults, ...known, ...saved, ...(design ? draft : {}) } as Look;
    made[design ? 'draft' : 'page'] = { loaded, version, look };
    return look;
}

export function useDraft(): Values {
    useSyncExternalStore(subscribe, () => version);
    return draft;
}
