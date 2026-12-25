import { resolvePanelDestination } from '@pterodactyl/sdk';
import type { AppArea, NavItem } from '@pterodactyl/sdk/theme';

export type Area = Exclude<AppArea, { kind: 'dashboard' }>;
export type Entry = NavItem & { readonly from: NavItem };

/** Two extensions can both call their page "main". Their address tells them apart, and stays the same when another one is installed. The panel itself still needs its own name for the page. */
export const entryId = (item: NavItem) =>
    (item.extensionId && resolvePanelDestination(item.destination).pathname.replace(/^\/(?:server\/[^/]+|panel|account)\//, '').replace(/[^\w./-]/g, '').slice(0, 80)) || item.id;

/** What the panel itself has in its admin area. */
export const own = ['index', 'activity', 'settings', 'users', 'locations', 'nodes', 'servers', 'databases', 'mounts', 'eggs', 'tags', 'api'];
export const pathOf = (item: NavItem) => resolvePanelDestination(item.destination).pathname;
export const byteprint = (item: NavItem) => pathOf(item) === '/panel/byteprint';
/** Byteprint has extensions, themes and the pages they bring in one place. Without it they stay in the menu. */
function gathered(items: readonly NavItem[]): readonly NavItem[] {
    return items.some(byteprint) ? items.filter((item) => own.includes(entryId(item)) || byteprint(item)) : items;
}
export const entriesOf = (items: readonly NavItem[]): readonly Entry[] => items.map((from) => ({ ...from, id: entryId(from), from }));
export const areaItems = (area: Area): readonly Entry[] => entriesOf(area.kind === 'server' && area.adminLink ? [...area.nav.items, area.adminLink] : area.kind === 'admin' ? gathered(area.nav.items) : area.nav.items);

interface Screen {
    readonly id: string;
    readonly area: 'server' | 'account' | 'admin' | 'dashboard';
    readonly parent?: string;
    readonly path: string;
    readonly nav?: { readonly label: string };
}
interface Installed {
    readonly id: string;
    readonly version?: string;
    readonly entry?: string;
    readonly screens?: readonly Screen[] | null;
}
/** What the panel tells every page about its extensions. */
export const installed = (): readonly Installed[] => (globalThis as { SiteConfiguration?: { extensions?: readonly Installed[] } }).SiteConfiguration?.extensions ?? [];
/** The name the maker of a page gave it. The menu has it in the language of the person. */
export const english = (item: NavItem): string =>
    (item.extensionId && installed().find(({ id }) => id === item.extensionId)?.screens?.find(({ id }) => id === item.id)?.nav?.label) || item.label;
