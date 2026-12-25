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
const reads = ['file.read', 'file.read-content'];
const one = (part: string, name: string, slot: Slot, needs?: readonly string[], more?: string): ToolPart => ({ part, name, slot, needs, more });
/**
 * The tools whose tabs have an address and listen to it (docs/menu.md), from which version on, and their tabs. The first one is what the
 * page shows without an address.
 */
export const tools: Readonly<Record<string, { readonly since: string; readonly parts: readonly ToolPart[] }>> = {
    arktools: { since: '1.0.1', parts: [one('overview', w('Overview'), 'overview'), one('rates', w('Rates'), 'settings', reads, 'experience taming harvest'), one('people', w('People'), 'players', ['ext.arktools.people', ...reads], 'admin whitelist'), one('map', w('Map'), 'worlds'), one('saves', w('Saves and wipe'), 'worlds', ['file.read']), one('mods', w('Mods'), 'mods'), one('cluster', w('Cluster'), 'network', undefined, 'transfer')] },
    cfxtools: { since: '1.0.2', parts: [one('overview', w('Overview'), 'overview', reads), one('people', w('People'), 'players', ['ext.cfxtools.people', ...reads], 'players ban'), one('permissions', w('Permissions'), 'players', ['ext.cfxtools.permissions', ...reads], 'ace admin'), one('resources', w('Resources'), 'mods', reads, 'scripts mods'), one('versions', w('Versions'), 'version', reads, 'artifact'), one('sets', w('Ready made'), 'more', reads, 'sets')] },
    rusttools: { since: '1.0.2', parts: [one('wipes', w('Wipes'), 'overview', undefined, 'map seed'), one('settings', w('Settings'), 'settings', ['ext.rusttools.settings', ...reads]), one('people', w('People'), 'players', ['ext.rusttools.people', ...reads], 'players ban'), one('rights', w('Permissions'), 'players', ['ext.rusttools.permissions', 'control.console'], 'groups'), one('plugins', w('Plugins'), 'mods', ['file.read'], 'oxide carbon umod')] },
    satisfactorytools: { since: '1.0.1', parts: [one('overview', w('Overview'), 'overview'), one('settings', w('Settings'), 'settings', ['ext.satisfactorytools.settings']), one('saves', w('Saves'), 'worlds', ['ext.satisfactorytools.saves']), one('server', w('Server'), 'more')] },
    zomboidtools: { since: '1.0.2', parts: [one('overview', w('Overview'), 'overview'), one('sandbox', w('Sandbox rules'), 'settings', ['ext.zomboidtools.sandbox', ...reads], 'zombies'), one('people', w('Players'), 'players', ['ext.zomboidtools.people', ...reads]), one('world', w('World reset'), 'worlds', ['ext.zomboidtools.world', ...reads], 'wipe'), one('mods', w('Mods'), 'mods', reads, 'workshop'), one('restarts', w('Messages and restarts'), 'more', ['ext.zomboidtools.restart', 'control.console'])] },
    terraria: { since: '1.0.0', parts: [one('overview', w('Overview'), 'overview'), one('settings', w('Settings'), 'settings', ['ext.terraria.settings', ...reads]), { ...one('players', w('Players'), 'players', reads, 'ban whitelist'), any: ['ext.terraria.players', 'ext.terraria.accounts'] }, one('worlds', w('Worlds'), 'worlds', ['ext.terraria.worlds', ...reads], 'map seed'), { ...one('mods', w('Mods'), 'mods', ['ext.terraria.mods', ...reads], 'plugins'), rare: true }, one('version', w('Version'), 'version', ['ext.terraria.version', ...reads], 'tshock tmodloader update'), { ...one('more', w('Events and restarts'), 'more'), any: ['ext.terraria.act', 'ext.terraria.restart', 'ext.terraria.players'] }] },
    palworld: { since: '1.0.0', parts: [one('overview', w('Overview'), 'overview'), one('settings', w('Settings'), 'settings', ['ext.palworld.settings', ...reads], 'rates experience'), one('players', w('Players'), 'players', ['ext.palworld.players'], 'ban'), one('worlds', w('Worlds'), 'worlds', ['ext.palworld.worlds', ...reads], 'saves'), one('mods', w('Mods'), 'mods', ['ext.palworld.mods', ...reads]), one('version', w('Version'), 'version', reads, 'update'), { ...one('more', w('Events and restarts'), 'more'), any: ['ext.palworld.restart', 'ext.palworld.settings'] }] },
};

/** Tools from before their tabs had an address. They keep a row of their own that Roost can neither fill nor hide without losing its pages. */
export const isOld = (extensionId: string, version?: string): boolean => Object.hasOwn(tools, extensionId) && !since(version ?? '', tools[extensionId].since);
