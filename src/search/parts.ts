import { w } from '../key';
import { tools } from '../menu/tools';

/** Parts of pages that have an address of their own, by extension. `more`: other words people look for. */
interface Part {
    readonly name: string;
    readonly search?: Readonly<Record<string, string>>;
    readonly hash?: string;
    readonly more?: string;
}
const tab = (id: string, name: string, more?: string): Part => ({ name, search: { tab: id }, more });
export const parts: Readonly<Record<string, readonly Part[]>> = {
    // The first tab of the tools is the page itself.
    ...Object.fromEntries(Object.entries(tools).map(([id, { parts: list }]) => [id, list.slice(1).filter(({ rare }) => !rare).map(({ part, name, more }): Part => ({ name, hash: `part=${part}`, more }))])),
    files: [tab('search', w('Search in files'), 'find text grep'), tab('space', w('What takes the space'), 'size disk large'), tab('pull', w('Fetch from an address'), 'download url'), tab('versions', w('Earlier versions of files'), 'history undo')],
    market: [tab('installed', w('What is installed'), 'plugins mods updates'), tab('changes', w('What was changed'), 'history')],
    players: [tab('history', w('Who was here'), 'history joined')],
};
/** Other words for pages, as people type them. In English: the names in the language of the page come from the page itself. */
export const also: Readonly<Record<string, string>> = {
    index: 'terminal start stop', files: 'folder upload ftp sftp', databases: 'mysql sql', schedules: 'cron timer restart', users: 'subusers friends share access', backups: 'copy restore', network: 'ports ip allocation', startup: 'java docker variables command',
    settings: 'rename reinstall sftp password', activity: 'log history audit', config: 'server.properties settings', market: 'plugins mods modpacks modrinth', versions: 'paper jar update java', worlds: 'map seed upload reset', 'server-list': 'motd icon message', support: 'ticket help', nodes: 'wings machine', eggs: 'games', api: 'key token',
};
