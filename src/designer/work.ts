import { http } from '@pterodactyl/sdk';
import { readRules, type Rule } from '../rules';
import { why } from './why';
import { readWords, type Said } from '../said';
import { goodPicture, goodUrl, isIcon as icon, isObject as object, readBoards, readFolders, readHidden, readOrder, setContent, LISTS, type Alert, type Content, type Folder, type Link, type WorldRule } from '../content';
import { dropDraft, fits, markSaved, settings, tryOut, useDraft, type Values } from '../look';
import { shared } from '../shell/state';
import { scenes } from '../world/draw';
import { t } from '../lang';

export interface Lists {
    alerts: Alert[];
    links: Link[];
    icons: Record<string, string>;
    worlds: WorldRule[];
    boards: Content['boards'];
    order: Content['order'];
    hidden: Content['hidden'];
    rules: readonly Rule[];
    words: readonly Said[];
    folders: readonly Folder[];
}
const copy = ({ alerts, links, icons, worlds, boards, order, hidden, rules, words, folders }: Content): Lists => ({ boards, order, hidden, rules, words, folders, alerts: [...alerts], links: [...links], icons: { ...icons }, worlds: [...worlds] });

/** Alerts, links and icons as the administrator edits them, half-typed addresses included. Null while untouched. */
const lists = shared<Lists | null>(null);
let kept: Lists | null = null;

/** Lists survive a reload of the page like the settings do, for this tab only. */
function putLists(next: Lists | null) {
    lists.set(next);
    try {
        if (next) sessionStorage.setItem(LISTS, JSON.stringify(next));
        else sessionStorage.removeItem(LISTS);
    } catch {
        // Without storage they only live until the page is loaded again.
    }
}
/** Takes up the lists somebody was working on. */
export function restoreLists(): void {
    try {
        const found: unknown = JSON.parse(sessionStorage.getItem(LISTS) ?? 'null');
        if (object(found)) putLists(readLists(found));
    } catch {
        // A draft nobody can read is no draft.
    }
}

interface Step {
    values: Values;
    lists: Lists | null;
    key: string;
    time: number;
}
const past = shared<readonly Step[]>([]);
const ahead = shared<readonly Step[]>([]);
/** Goes up when everything changes at once: another design, one step back from it. */
const leap = shared(0);

/** Remembers how it was, once for a colour that is dragged around, and once for a part that is pulled, however long that takes. */
function remember(key: string, values: Values) {
    if (ahead.get().length) ahead.set([]);
    const last = past.get().at(-1);
    if (last && last.key === key && (key.startsWith('pull:') || Date.now() - last.time < 900)) {
        last.time = Date.now();
        return;
    }
    past.set([...past.get().slice(-49), { values: { ...values }, lists: lists.get(), key, time: Date.now() }]);
}

export function useWork(content: Content) {
    const draft = useDraft();
    const edited = lists.use();
    const steps = past.use();
    const later = ahead.use();
    const leaps = leap.use();
    const step = (from: typeof past, to: typeof past) => {
        const last = from.get().at(-1);
        if (!last) return;
        if (last.key === 'file') leap.set(leap.get() + 1);
        from.set(from.get().slice(0, -1));
        to.set([...to.get(), { values: { ...draft }, lists: lists.get(), key: last.key === 'file' ? 'file' : '', time: 0 }]);
        dropDraft(last.values);
        putLists(last.lists);
    };
    kept ??= copy(content);
    const now = edited ?? kept;

    const setLists = putLists;

    return {
        lists: now,
        /** As everybody sees it. */
        kept,
        leap: leaps,
        dirty: Object.keys(draft).length > 0 || edited !== null,
        canUndo: steps.length > 0,
        canRedo: later.length > 0,
        change(values: Values) {
            remember(Object.keys(values).join(), draft);
            tryOut(values);
        },
        /** `key` names a change that goes on for a while, so that it is one step to undo. */
        edit(part: Partial<Lists>, key = `lists:${Object.keys(part).join()}`) {
            remember(key, draft);
            setLists({ ...now, ...part });
        },
        /** A whole design from a file: one step to undo. */
        open(values: Values, next: Lists) {
            remember('file', draft);
            leap.set(leap.get() + 1);
            tryOut(values);
            setLists(next);
        },
        undo: () => step(past, ahead),
        redo: () => step(ahead, past),
        drop() {
            remember('file', draft);
            leap.set(leap.get() + 1);
            dropDraft();
            setLists(null);
        },
        /** Null when it worked, else what went wrong. What was saved before the error stays saved. */
        async save(): Promise<string | null> {
            try {
                if (Object.keys(draft).length) {
                    await http.patch('/api/admin/extensions/roost/look', { settings: draft });
                    markSaved(draft);
                }
                if (edited) {
                    await http.put('/api/admin/extensions/roost/content', edited);
                    kept = edited;
                    setLists(null);
                    setContent(edited);
                }
                past.set([]);
                ahead.set([]);
                return null;
            } catch (cause) {
                return why(cause);
            }
        },
    };
}
export type Work = ReturnType<typeof useWork>;

/** Pictures go to the panel at once: it checks them and gives them an address. */
export async function sendPicture(key: string, file: File | null): Promise<string | null> {
    try {
        const url = `/api/admin/extensions/roost/look/${key}/image`;
        const body = new FormData();
        if (file) body.append('file', file);
        const { data } = await (file ? http.post(url, body) : http.delete(url));
        markSaved({ [key]: (data.value as string | null) ?? null });
        return null;
    } catch (cause) {
        return why(cause);
    }
}

/** Every value but the pictures, which stay where they are. */
export const plainOf = (values: Values): Values => Object.fromEntries(Object.entries(values).filter(([key, value]) => settings[key] && settings[key].type !== 'image' && value !== null && value !== undefined));

export function download(values: Values, { alerts, links, icons, worlds, boards, order, hidden, rules, words, folders }: Lists) {
    const own = plainOf(values);
    const file = new Blob([JSON.stringify({ roost: 1, settings: own, alerts, links, icons, worlds, boards, order, hidden, rules, words, folders }, null, 2)], { type: 'application/json' });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: 'roost-design.json' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}


const text = (value: unknown, max: number): value is string => typeof value === 'string' && value !== '' && value.length <= max;
const maybe = (value: unknown, good: (value: string) => boolean): boolean => value === null || value === undefined || (typeof value === 'string' && good(value));
const date = (value: string) => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) && !Number.isNaN(Date.parse(value));
const one = (value: unknown, ...of: string[]): boolean => typeof value === 'string' && of.includes(value);

type Raw = Record<string, unknown>;
/** The same rules as php/Content.php, so a damaged file cannot break the page it is tried on. */
const good = {
    alert: (a: Raw) =>
        typeof a.id === 'string' && /^[a-z0-9]{4,24}$/.test(a.id) && one(a.kind, 'info', 'success', 'warning', 'danger') && one(a.place, 'everywhere', 'servers', 'signin') &&
        typeof a.closable === 'boolean' && maybe(a.title, (v) => v.length <= 120) && maybe(a.text, (v) => v.length <= 2000) && maybe(a.from, date) && maybe(a.until, date),
    link: (l: Raw) => text(l.label, 40) && text(l.url, 500) && goodUrl(l.url) && maybe(l.icon, icon) && one(l.place, 'menu', 'top', 'signin'),
    world: (w: Raw) => text(w.match, 80) && typeof w.scene === 'string' && Object.hasOwn(scenes, w.scene) && maybe(w.picture, (v) => v.length <= 500 && goodPicture(v)),
};

export function readLists(found: Raw): Lists {
    const list = <T,>(value: unknown, fine: (item: Raw) => boolean, max: number) =>
        (Array.isArray(value) ? value.filter(object).filter(fine).slice(0, max) : []) as unknown as T[];
    const icons = object(found.icons) ? Object.entries(found.icons).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && icon(entry[1])) : [];
    const alerts = list<Alert>(found.alerts, good.alert, 20);
    return {
        alerts: alerts.filter((alert, at) => alerts.findIndex((other) => other.id === alert.id) === at),
        links: list<Link>(found.links, good.link, 12),
        icons: Object.fromEntries(icons.filter(([name]) => /^[a-z]+:[A-Za-z0-9._/-]{1,80}$/.test(name)).slice(0, 80)),
        worlds: list<WorldRule>(found.worlds, good.world, 60),
        boards: readBoards(found.boards),
        order: readOrder(found.order),
        hidden: readHidden(found.hidden),
        rules: readRules(found.rules),
        words: readWords(found.words),
        folders: readFolders(found.folders),
    };
}

/** Reads a design somebody saved. Values Roost does not know are left out; the panel checks everything again on Save. */
export async function readDesign(file: File): Promise<{ values: Values; lists: Lists } | string> {
    const wrong = t('This is not a design from Roost.');
    if (file.size > 700_000) return wrong;
    let found: unknown;
    try {
        found = JSON.parse(await file.text());
    } catch {
        return wrong;
    }
    if (!object(found) || found.roost !== 1 || !object(found.settings)) return wrong;
    const values = Object.entries(found.settings).filter(([key, value]) => Object.hasOwn(settings, key) && fits(settings[key], value));
    return { values: Object.fromEntries(values) as Values, lists: readLists(found) };
}

export const defaults: Values = Object.fromEntries(
    Object.entries(settings)
        .filter(([, setting]) => setting.type !== 'image')
        .map(([key, setting]) => [key, setting.default ?? null])
);
