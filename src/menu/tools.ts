import { w } from '../key';
import { since } from './join';
import type { Slot } from './places';

/** A tab inside the tools of a game. `needs`: the rights without which the tools do not show it. */
export interface ToolPart {
    readonly part: string;
    readonly name: string;
    readonly slot: Slot;
    readonly needs?: readonly string[];
    /** One of these is enough beside them. At most three. */
    readonly any?: readonly string[];
    /** Not every server has it, and only the tools know: it stands in the row once their page has shown it. */
    readonly rare?: boolean;
    /** Other words people look for. */
    readonly more?: string;
}
/**
 * The pages of other extensions beside the tools of a game, by the id of the extension. 'out': it has nothing for this game, or only
 * leads to the tools. 'double': the tools do the same. Its address and the search go on. What adds something is called after that. Looked at game by game, see docs/menu.md.
 */
export type Beside = Readonly<Record<string, 'out' | 'double' | { readonly name: string; readonly search?: Readonly<Record<string, string>> }>>;
// The tools know who is on; Players also remembers those who left.
const who = { name: w('Who was here'), search: { other: '1', list: 'known' } };
// Worlds are in the tools; Saves also wipes them, by plan too, and copies them.
const wipes = { name: w('Wipes and copies') };
// The tools have the settings with their meaning; Config opens the files.
const files = { name: w('Settings files') };
const reads = ['file.read', 'file.read-content'];
const one = (part: string, name: string, slot: Slot, needs?: readonly string[], more?: string): ToolPart => ({ part, name, slot, needs, more });
/**
 * The tools whose tabs have an address and listen to it (docs/menu.md), from which version on, and their tabs. The first one is what the
 * page shows without an address.
 */
export const tools: Readonly<Record<string, { readonly since: string; readonly parts: readonly ToolPart[]; readonly beside?: Beside }>> = {
    arktools: { since: '1.0.1', beside: { players: who, saves: 'out' }, parts: [one('overview', w('Overview'), 'overview'), one('rates', w('Rates'), 'settings', reads, 'experience taming harvest'), one('people', w('People'), 'players', ['ext.arktools.people', ...reads], 'admin whitelist'), one('map', w('Map'), 'worlds'), one('saves', w('Saves and wipe'), 'worlds', ['file.read']), one('mods', w('Mods'), 'mods'), one('cluster', w('Cluster'), 'network', undefined, 'transfer')] },
    cfxtools: { since: '1.0.2', beside: { players: who, saves: 'out', config: files }, parts: [one('overview', w('Overview'), 'overview', reads), one('people', w('People'), 'players', ['ext.cfxtools.people', ...reads], 'players ban'), one('permissions', w('Permissions'), 'players', ['ext.cfxtools.permissions', ...reads], 'ace admin'), one('resources', w('Resources'), 'mods', reads, 'scripts mods'), one('versions', w('Versions'), 'version', reads, 'artifact'), one('sets', w('Ready made'), 'more', reads, 'sets')] },
    rusttools: { since: '1.0.2', beside: { players: who, saves: 'out', config: files }, parts: [one('wipes', w('Wipes'), 'overview', undefined, 'map seed'), one('settings', w('Settings'), 'settings', ['ext.rusttools.settings', ...reads]), one('people', w('People'), 'players', ['ext.rusttools.people', ...reads], 'players ban'), one('rights', w('Permissions'), 'players', ['ext.rusttools.permissions', 'control.console'], 'groups'), one('plugins', w('Plugins'), 'mods', ['file.read'], 'oxide carbon umod')] },
    satisfactorytools: { since: '1.0.1', beside: { saves: wipes, config: files }, parts: [one('overview', w('Overview'), 'overview'), one('settings', w('Settings'), 'settings', ['ext.satisfactorytools.settings']), one('saves', w('Saves'), 'worlds', ['ext.satisfactorytools.saves']), one('server', w('Server'), 'more')] },
    zomboidtools: { since: '1.0.2', beside: { players: who, saves: 'out' }, parts: [one('overview', w('Overview'), 'overview'), one('sandbox', w('Sandbox rules'), 'settings', ['ext.zomboidtools.sandbox', ...reads], 'zombies'), one('people', w('Players'), 'players', ['ext.zomboidtools.people', ...reads]), one('world', w('World reset'), 'worlds', ['ext.zomboidtools.world', ...reads], 'wipe'), one('mods', w('Mods'), 'mods', reads, 'workshop'), one('restarts', w('Messages and restarts'), 'more', ['ext.zomboidtools.restart', 'control.console'])] },
    terraria: { since: '1.0.0', beside: { players: who, saves: wipes, config: files }, parts: [one('overview', w('Overview'), 'overview'), one('settings', w('Settings'), 'settings', ['ext.terraria.settings', ...reads]), { ...one('players', w('Players'), 'players', reads, 'ban whitelist'), any: ['ext.terraria.players', 'ext.terraria.accounts'] }, one('worlds', w('Worlds'), 'worlds', ['ext.terraria.worlds', ...reads], 'map seed'), { ...one('mods', w('Mods'), 'mods', ['ext.terraria.mods', ...reads], 'plugins'), rare: true }, one('version', w('Version'), 'version', ['ext.terraria.version', ...reads], 'tshock tmodloader update'), { ...one('more', w('Events and restarts'), 'more'), any: ['ext.terraria.act', 'ext.terraria.restart', 'ext.terraria.players'] }] },
    factorio: { since: '1.0.0', beside: { players: 'double', saves: wipes, config: files }, parts: [one('overview', w('Overview'), 'overview'), one('settings', w('Settings'), 'settings', ['ext.factorio.settings', ...reads]), one('map', w('New map'), 'worlds', ['ext.factorio.map', ...reads], 'seed preview'), one('saves', w('Saves'), 'worlds', ['ext.factorio.saves', ...reads]), one('players', w('Players'), 'players', ['ext.factorio.players', ...reads], 'ban whitelist'), one('mods', w('Mods'), 'mods', ['ext.factorio.mods', ...reads]), one('version', w('Version'), 'version', ['ext.factorio.version', ...reads], 'update'), one('plans', w('Restarts'), 'more', ['ext.factorio.restart'])] },
    palworld: { since: '1.0.0', beside: { players: 'double', saves: wipes, config: files }, parts: [one('overview', w('Overview'), 'overview'), one('settings', w('Settings'), 'settings', ['ext.palworld.settings', ...reads], 'rates experience'), one('players', w('Players'), 'players', ['ext.palworld.players'], 'ban'), one('worlds', w('Worlds'), 'worlds', ['ext.palworld.worlds', ...reads], 'saves'), one('mods', w('Mods'), 'mods', ['ext.palworld.mods', ...reads]), one('version', w('Version'), 'version', reads, 'update'), { ...one('more', w('Events and restarts'), 'more'), any: ['ext.palworld.restart', 'ext.palworld.settings'] }] },
};

/** Tools from before their tabs had an address. They keep a row of their own that Roost can neither fill nor hide without losing its pages. */
export const isOld = (extensionId: string, version?: string): boolean => Object.hasOwn(tools, extensionId) && !since(version ?? '', tools[extensionId].since);

interface Near {
    readonly extensionId?: string;
    readonly slot: Slot | null;
    readonly name: string;
    readonly label: string;
}
/** What the pages in the row of a game are called next to its tools. `parts`: those this person sees, `t`: the words in their language. */
export const besides = (tool: string | undefined, parts: readonly { readonly slot: Slot }[], row: readonly Near[], t: (text: string) => string) => ({ extensionId = '', slot, name, label }: Near) => {
    // Minecraft has Worlds. The owner sees Saves there as well, to describe a game that it is not.
    if (extensionId === 'saves' && row.some((one) => one.extensionId === 'worlds')) return 'out' as const;
    // "Mods" beside "Mods and plugins" would tell nobody which is which.
    if (extensionId === 'market' && parts.some((part) => part.slot === 'mods') && [w('Mods'), w('Plugins'), w('Mods and plugins')].some((one) => name === t(one))) return { name: label };
    const list = tool && Object.hasOwn(tools, tool) ? tools[tool]!.beside : undefined;
    const said = list && Object.hasOwn(list, extensionId) ? list[extensionId] : undefined;
    if (said === 'out') return said;
    // Who may not open that part of the tools still has the page.
    if (said === 'double') return parts.some((part) => part.slot === slot) ? 'out' : undefined;
    // A name the owner gave in Plans stays.
    return said && (name === label || name === t('Settings')) ? { name: t(said.name), search: said.search } : undefined;
};
