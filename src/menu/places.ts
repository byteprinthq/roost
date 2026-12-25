import { arranged } from '../arranged';
import { w } from '../key';
import { words } from '../world/pick';

/** The tabs of a game, always in this order. */
export const slots = ['overview', 'settings', 'players', 'worlds', 'mods', 'version', 'list', 'network', 'more'] as const;
export type Slot = (typeof slots)[number];
/** The groups of the menu of a server and of the admin area, in their order. */
export const groups = {
    server: { title: w('Server'), icon: 'server' },
    files: { title: w('Files and backups'), icon: 'folder-archive' },
    plan: { title: w('Plans and alerts'), icon: 'calendar-clock' },
    network: { title: w('Network'), icon: 'network' },
    people: { title: w('People'), icon: 'users-round' },
    help: { title: w('Help'), icon: 'life-buoy' },
    servers: { title: w('Servers'), icon: 'server' },
    machines: { title: w('Machines'), icon: 'hard-drive' },
    games: { title: w('Games'), icon: 'gamepad-2' },
    panel: { title: w('Panel'), icon: 'settings-2' },
    other: { title: w('More'), icon: 'ellipsis' },
} as const;
export type Group = keyof typeof groups;
/** The entry of the game itself, for the lists of the studio: hidden, icon. */
export const GAME = 'game-pages';

/** Where a page stands. `entry`: not among the tabs of the game, but where it belongs in the menu. */
export type At = { readonly top: true } | { readonly tab: Slot } | { readonly group: Group } | { readonly titled: string } | { readonly search: true } | { readonly entry: true };
/** What somebody says about a page. What is left out is decided by the next one who is asked. */
export interface Said {
    readonly at?: At;
    readonly name?: string;
    readonly icon?: string;
    readonly order?: number;
}
export interface Page {
    /** As in the lists of the studio: "files", "server-list". */
    readonly id: string;
    readonly label: string;
    /** The name its maker gave it, in English. */
    readonly english: string;
    readonly icon: string | null;
    readonly group: string | null;
    readonly extensionId?: string;
}

const top = { top: true } as const;
const tab = (slot: Slot, name?: string): Said => ({ at: { tab: slot }, ...(name ? { name } : {}) });
const inside = (group: Group): Said => ({ at: { group } });

/** The panel's own pages by their id. */
const core: Record<'server' | 'admin', Record<string, Said>> = {
    server: {
        index: { at: top }, startup: inside('server'), settings: inside('server'), activity: inside('server'), admin: inside('server'), files: inside('files'), databases: inside('files'),
        backups: inside('files'), schedules: inside('plan'), network: inside('network'), users: inside('people'),
    },
    admin: {
        index: { at: top }, servers: inside('servers'), mounts: inside('servers'), databases: inside('servers'), nodes: inside('machines'), locations: inside('machines'), eggs: inside('games'), tags: inside('games'),
        users: inside('people'), activity: inside('panel'), settings: inside('panel'), api: inside('panel'),
    },
};
/** Pages of extensions by the id of the extension. The game's own tools come first: they are its overview. */
const known: Record<'server' | 'admin', Record<string, Said>> = {
    server: {
        arktools: tab('overview', w('Overview')), cfxtools: tab('overview', w('Overview')), rusttools: tab('overview', w('Overview')), satisfactorytools: tab('overview', w('Overview')), zomboidtools: tab('overview', w('Overview')), terraria: tab('overview', w('Overview')), palworld: tab('overview', w('Overview')), factorio: tab('overview', w('Overview')),
        config: tab('settings', w('Settings')), players: tab('players'), worlds: tab('worlds'), saves: tab('worlds'), market: tab('mods'), versions: tab('version', w('Version')), motd: tab('list'), network: tab('network', w('Network')), eggs: tab('more'),
        apps: inside('server'), logs: inside('server'), scanner: inside('server'), splitter: inside('server'), insights: inside('server'),
        files: inside('files'), 'backups-plus': inside('files'), 'databases-plus': inside('files'), importer: inside('files'), trash: inside('files'),
        automation: inside('plan'), commands: inside('plan'), alerts: inside('plan'), subdomains: inside('network'), proxy: inside('network'), staff: inside('people'),
        helper: inside('help'), support: inside('help'), zrzurbot: inside('help'),
    },
    admin: {
        byteprint: { at: top }, fleet: inside('servers'), plans: inside('servers'), 'backups-plus': inside('servers'), splitter: inside('servers'), node: inside('machines'), subdomains: inside('machines'), proxy: inside('machines'), scanner: inside('machines'),
        insights: inside('machines'), library: inside('games'), eggs: inside('games'), config: inside('games'), commands: inside('games'), signin: inside('people'), signup: inside('people'), staff: inside('people'), support: inside('people'), news: inside('people'), shop: inside('people'),
        languages: inside('panel'), seasons: inside('panel'), alerts: inside('panel'), helper: inside('panel'), zrzurbot: inside('panel'), pages: inside('panel'), roost: inside('panel'),
    },
};

/** Words an extension nobody has sorted brings in its name, for a last guess. Games first. */
const hints: Record<'server' | 'admin', readonly (readonly [string, Said])[]> = {
    server: [
        ['player players', tab('players')], ['world worlds save saves map', tab('worlds')], ['plugin plugins mod mods modpack modpacks addon addons workshop', tab('mods')], ['version versions jar', tab('version')],
        ['backup backups file files database databases sftp storage disk trash', inside('files')], ['schedule schedules task tasks automation alert alerts command commands webhook webhooks reminder', inside('plan')],
        ['network port ports domain domains subdomain subdomains dns proxy firewall', inside('network')], ['user users people team member members staff subuser', inside('people')], ['help support ticket tickets docs guide wiki faq chat bot', inside('help')],
        ['server startup log logs console usage stats statistics resources security settings', inside('server')],
    ],
    admin: [
        ['node nodes machine location locations domain domains network wings', inside('machines')], ['egg eggs game games library', inside('games')], ['server servers backup backups plan plans', inside('servers')],
        ['user users people staff support ticket tickets shop billing sign login news', inside('people')], ['setting settings theme themes design language languages api panel extension extensions', inside('panel')],
    ],
};

/** The words an extension may write as `nav.group` in its extension.json, see docs/menu.md: "Game / Mods", "Files and backups". Another word gets a group of its own. */
const named: Record<string, At> = {
    top, ...Object.fromEntries(Object.entries(groups).flatMap(([id, { title }]) => [id, title.toLowerCase()].map((one) => [one, { group: id as Group }]))),
    ...Object.fromEntries(slots.map((slot) => [`game / ${slot}`, { tab: slot }])), game: { tab: 'more' }, 'game / plugins': { tab: 'mods' }, 'game / saves': { tab: 'worlds' }, 'game / server list': { tab: 'list' },
};
const asked = (group: string | null): Said => {
    const wish = group?.trim().toLowerCase().replace(/\s*\/\s*/, ' / ');
    return wish ? { at: Object.hasOwn(named, wish) ? named[wish] : { titled: group!.trim() } } : {};
};
function guessed(area: 'server' | 'admin', { id, english }: Page): Said {
    // An extension that is called like a game, "Terraria" or "Tools for ARK", is made for it.
    if (area === 'server' && games.some(({ name }) => english.replace(/^Tools for /, '').toLowerCase() === name.toLowerCase())) return tab('overview', 'Overview');
    const said = words(`${english} ${id}`);
    return hints[area].find(([list]) => list.split(' ').some((word) => said.has(word)))?.[1] ?? inside('other');
}

/** What stands where, under what name: who is asked first wins. The owner's own order and hidden entries of the studio are applied in `layout`. */
export function placeOf(area: 'server' | 'admin', page: Page, plans?: Said): Said & { readonly at: Exclude<At, { readonly entry: true }> } {
    const table = page.extensionId ? (Object.hasOwn(known[area], page.extensionId) ? known[area][page.extensionId] : undefined) : core[area][page.id];
    const usual = asked(page.group).at ?? table?.at ?? guessed(area, page).at!;
    const wish = plans?.at;
    const at = !wish ? usual : 'entry' in wish ? ('tab' in usual || 'search' in usual ? top : usual) : 'tab' in wish && wish.tab === 'more' && 'tab' in usual ? usual : wish;
    return { at: at as Exclude<At, { readonly entry: true }>, name: plans?.name ?? ('tab' in at ? table?.name : undefined), icon: plans?.icon, order: plans?.order };
}

export interface Game {
    readonly name: string;
    readonly icon: string;
}
/** Games by the words a server is described with. `tool`: the extension made for this game; where it shows itself, the game is certain. */
const games: readonly (Game & { readonly words: string; readonly tool?: string })[] = [
    { name: 'RedM', icon: 'car-front', words: 'redm vorp rdr3' },
    { name: 'FiveM', icon: 'car-front', words: 'fivem fxserver qbcore esx cfx', tool: 'cfxtools' },
    { name: 'Rust', icon: 'flame', words: 'rust rustdedicated', tool: 'rusttools' },
    { name: 'ARK', icon: 'bone', words: 'ark arkascended shootergame', tool: 'arktools' },
    { name: 'Project Zomboid', icon: 'biohazard', words: 'zomboid projectzomboid', tool: 'zomboidtools' },
    { name: 'Satisfactory', icon: 'factory', words: 'satisfactory factorygame', tool: 'satisfactorytools' },
    { name: 'Palworld', icon: 'paw-print', words: 'palworld palserver', tool: 'palworld' },
    { name: 'Valheim', icon: 'axe', words: 'valheim' },
    { name: 'Terraria', icon: 'tree-pine', words: 'terraria tshock tmodloader', tool: 'terraria' },
    { name: 'Factorio', icon: 'cog', words: 'factorio', tool: 'factorio' },
    { name: 'Counter-Strike', icon: 'crosshair', words: 'csgo cs2 counterstrike counter' },
    { name: 'Garry’s Mod', icon: 'wrench', words: 'garrysmod gmod garrys garry' },
    { name: 'DayZ', icon: 'tent-tree', words: 'dayz' },
    { name: '7 Days to Die', icon: 'calendar-days', words: '7daystodie 7dtd sdtd' },
    { name: 'Hytale', icon: 'mountain', words: 'hytale' },
    { name: 'Minecraft', icon: 'pickaxe', words: 'minecraft mcjava bedrock pocketmine paper papermc spigot bukkit purpur forge neoforge fabric quilt sponge folia bungeecord velocity waterfall' },
];
/** The game of a server: by the tools that are there for it, then by its words, the most telling first. Null when nobody can tell. */
export function gameOf(tools: readonly string[], texts: readonly (string | null | undefined)[]): Game | null {
    const found = texts.map((text) => words(text ?? ''));
    const by = (list: typeof games) => found.map((text) => list.find((game) => game.words.split(' ').some((word) => text.has(word)))).find(Boolean);
    // Tools for one game can serve its sister too: FiveM and RedM.
    const own = games.find(({ tool }) => tool && tools.includes(tool));
    if (own) return own.name === 'FiveM' ? (by(games.slice(0, 2)) ?? own) : own;
    // Only Minecraft has these pages.
    return by(games) ?? (tools.some((one) => one === 'motd' || one === 'versions') ? games.find(({ name }) => name === 'Minecraft')! : null);
}
/** Where people say plugins, and where mods. Both, when nobody can tell. */
export const modsAre = (texts: readonly (string | null | undefined)[]): string => {
    const found = texts.map((text) => words(text ?? ''));
    const has = (list: string) => found.some((text) => list.split(' ').some((word) => text.has(word)));
    return has('forge neoforge fabric quilt') ? w('Mods') : has('paper papermc spigot bukkit purpur folia bungeecord velocity waterfall rust oxide carbon') ? w('Plugins') : has('java eula') ? w('Mods and plugins') : w('Mods');
};

export type Placed<T> = T & { readonly name: string; readonly face: string | null; readonly slot: Slot | null };
export interface Fold<T> {
    readonly id: string;
    readonly title: string;
    readonly icon: string;
    readonly items: readonly Placed<T>[];
}
export interface Layout<T> {
    readonly top: readonly Placed<T>[];
    /** The pages of the game, or none when there are fewer than two of them. */
    readonly tabs: readonly Placed<T>[];
    readonly folds: readonly Fold<T>[];
    /** Only the search finds these. */
    readonly away: readonly Placed<T>[];
}

/** The menu of an area out of its pages. `order`: how the owner arranged them. `mods`: "Plugins" or "Mods". */
export function layout<T extends Page>(area: 'server' | 'admin', pages: readonly T[], { order, plans = {}, mods }: { order?: readonly string[]; plans?: Readonly<Record<string, Said>>; mods?: string } = {}): Layout<T> {
    const all = arranged(pages, order).map((page, n) => {
        const said = placeOf(area, page, plans[page.extensionId ?? '']);
        const slot = 'tab' in said.at ? said.at.tab : null;
        const name = said.name ?? (slot === 'mods' && page.extensionId === 'market' ? mods : undefined) ?? page.label;
        return { at: said.at, n: said.order ?? n, first: said.order !== undefined, one: { ...page, name, face: said.icon ?? page.icon, slot } as Placed<T> };
    });
    // Those the owner gave a number in Plans come first, in the order of their numbers.
    all.sort((a, b) => Number(b.first) - Number(a.first) || a.n - b.n);
    const of = (test: (at: At, slot: Slot | null) => boolean) => all.filter(({ at, one }) => test(at, one.slot)).map(({ one }) => one);
    let tabs = of((at) => 'tab' in at);
    if (!order?.length && !all.some(({ first, one }) => first && one.slot)) tabs = slots.flatMap((slot) => tabs.filter((one) => one.slot === slot));
    // One page alone needs no row of tabs: it is an entry like the others, under its own name.
    const alone = tabs.length === 1 ? tabs.map((one) => ({ ...one, name: plans[one.extensionId ?? '']?.name ?? one.label, slot: null })) : [];
    const folds: Fold<T>[] = Object.entries(groups).map(([id, { title, icon }]) => ({ id, title, icon, items: of((at) => 'group' in at && at.group === id) }));
    const titled = [...new Set(all.flatMap(({ at }) => ('titled' in at ? [at.titled] : [])))];
    folds.push(...titled.map((title) => ({ id: `own-${title}`, title, icon: 'folder', items: of((at) => 'titled' in at && at.titled === title) })));
    // Nor does a group with one page need to be opened first.
    return { top: [...of((at) => 'top' in at), ...alone, ...folds.flatMap(({ items }) => (items.length === 1 ? items : []))], tabs: alone.length ? [] : tabs, folds: folds.filter(({ items }) => items.length > 1), away: of((at) => 'search' in at) };
}
