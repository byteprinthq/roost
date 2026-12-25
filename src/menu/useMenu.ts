import { useMemo } from 'react';
import { usePanelLocation } from '@pterodactyl/sdk';
import type { ServerLayoutModel } from '@pterodactyl/sdk/theme';
import { useContent } from '../content';
import { late, t } from '../lang';
import { useLook } from '../look';
import { fitting } from '../shell/fitting';
import { arranger } from '../shell/state';
import { areaItems, english, installed, pathOf, type Area, type Entry } from './entries';
import { GAME, gameOf, layout, modsAre, type Game, type Layout, type Page } from './places';
import { NONE, plansOf } from './plans';
import { shown } from './shown';
import { isOld } from './tools';

export type One = Entry & Page;
export interface Menu extends Layout<One> {
    readonly area: 'server' | 'admin';
    /** The entry of the game and where it leads. Null when its pages stand alone, or the owner took it away. */
    readonly game: (Game & { readonly opens: Layout<One>['top'][number]; readonly here: boolean }) | null;
    /** The page that is open. */
    readonly open: Layout<One>['top'][number] | null;
    /** All entries, wherever they stand. */
    readonly all: Layout<One>['top'];
}
const named = (title: string | null, game: Game): Game => (title ? { ...game, name: title } : game);
/** So few entries need no groups. */
const FEW = 12;
/** The page a game opens with when it has no tools of its own: what people look at most. */
const first = ['overview', 'players', 'mods', 'settings', 'worlds'];

const below = (path: string, item: One) => path === pathOf(item) || (!item.exact && path.startsWith(`${pathOf(item)}/`));
/** The entry whose page is open: the longest address that fits. */
export const openOf = <T extends One>(path: string, items: readonly T[]): T | null =>
    items.reduce<T | null>((best, item) => (below(path, item) && (!best || pathOf(item).length > pathOf(best).length) ? item : best), null);

/** What tells the game of a server, the most telling first. */
export const textsOf = ({ attributes: { egg_tags, egg_features, docker_image, invocation, name } }: ServerLayoutModel['server']) => [[...(egg_tags ?? []), ...(egg_features ?? [])].join(' '), docker_image, invocation, name];

/** The menu in groups, or null where it is one list: in the account, when there is little in it, or when the owner wants it so. */
export function useMenu(area: Area | null): Menu | null {
    const { menuAs } = useLook();
    const { order, hidden, icons } = useContent();
    const edit = arranger.use();
    const seen = shown.use();
    const words = late.use();
    const pathname = usePanelLocation().pathname.replace(/(.)\/+$/, '$1');
    const kind = area?.kind === 'server' || area?.kind === 'admin' ? area.kind : null;
    const server = area?.kind === 'server' ? area.server : null;
    const id = area?.kind === 'server' ? area.identifier : null;
    const items = area?.nav.items;
    const adminLink = area?.kind === 'server' ? area.adminLink : null;
    const made = useMemo(() => {
        if (!area || !kind) return null;
        const mine = order[kind];
        const plans = server ? plansOf(server) : NONE;
        const entries = areaItems(area).filter((item) => !(item.extensionId && plans.hidden.includes(item.extensionId)) && !hidden.includes(`${kind}:${item.id}`) && (kind === 'admin' || (seen.server === id ? seen.ids.has(item.id) || item.id === 'admin' : !item.extensionId)));
        // Whoever put the entries in an order gets exactly that, unless groups are what they chose. The studio moves entries in one list too.
        if (menuAs === 'list' || (menuAs !== 'groups' && mine?.length) || edit || (menuAs !== 'groups' && entries.length <= FEW)) return null;
        const fits = fitting(entries);
        const pages: One[] = entries.map((item) => ({ ...item, label: t(item.label), english: english(item.from), icon: icons[`${kind}:${item.id}`] ?? fits[item.id] }));
        const texts = server ? textsOf(server) : [];
        // Older tools of a game are an entry beside it: among its tabs there would be two rows, one above the other.
        const old = pages.flatMap(({ extensionId }) => (extensionId && isOld(extensionId, installed().find(({ id }) => id === extensionId)?.version) ? [extensionId] : []));
        const beside = Object.fromEntries(old.filter((one) => !(plans.said[one]?.at && 'search' in plans.said[one].at)).map((one) => [one, { ...plans.said[one], at: { entry: true } as const }]));
        const plan = layout(kind, pages, { order: mine, plans: { ...plans.said, ...beside }, mods: t(modsAre(texts)) });
        // Names of the table are English; those of the pages have been translated already.
        const said = <T extends One & { name: string }>(one: T): T => ({ ...one, name: one.name === one.label ? one.name : t(one.name) });
        const [top, tabs, away] = [plan.top.map(said), plan.tabs.map(said), plan.away.map(said)];
        const folds = plan.folds.map((fold) => ({ ...fold, title: t(fold.title), items: fold.items.map(said) }));
        return { area: kind, top, tabs, folds, away, all: [...top, ...tabs, ...folds.flatMap((fold) => fold.items), ...away], game: tabs.length ? named(plans.title, gameOf([...old, ...tabs.flatMap(({ extensionId }) => extensionId ?? [])], texts) ?? { name: t('Game'), icon: 'gamepad-2' }) : null };
    }, [kind, id, items, adminLink, server, seen, order, hidden, icons, menuAs, edit, words]);

    return useMemo(() => {
        if (!made) return null;
        const open = openOf(pathname, made.all);
        const { game, tabs } = made;
        const opens = first.map((slot) => tabs.find((one) => one.slot === slot)).find(Boolean) ?? tabs[0];
        return { ...made, open, game: game && !hidden.includes(`${made.area}:${GAME}`) ? { name: game.name, icon: icons[`${made.area}:${GAME}`] ?? game.icon, opens, here: tabs.some((one) => one.id === open?.id) } : null };
    }, [made, pathname, hidden, icons]);
}
