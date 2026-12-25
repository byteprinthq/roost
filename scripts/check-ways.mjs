// What stands where in the menu, what the search finds, and which file a page loads. Run: node --experimental-strip-types scripts/check-ways.mjs
// With the names of folders of extensions behind it, it also looks whether each of their pages in a server has a sure place.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({ resolve: (name, from, next) => next(/^\.\.?\//.test(name) && !/\.\w+$/.test(name) ? `${name}.ts` : name, from) });
const { gameOf, layout, modsAre, placeOf } = await import('../src/menu/places.ts');
const { score, wrong } = await import('../src/search/match.ts');
const { inRow, used } = await import('../src/menu/row.ts');
const { fileOf } = await import('../src/chunk.ts');

const page = (id, extensionId, more = {}) => ({ id, label: id, english: id, icon: null, group: null, extensionId, ...more });
const core = ['index', 'files', 'databases', 'schedules', 'users', 'backups', 'network', 'startup', 'settings', 'activity', 'admin'].map((id) => page(id));
const minecraft = [page('config', 'config'), page('server-list', 'motd'), page('players', 'players'), page('versions', 'versions'), page('market', 'market'), page('worlds', 'worlds'), page('proxy', 'network'), page('game', 'eggs')];
const ids = (list) => list.map((one) => one.id).join(' ');

// One entry for the game, its tabs always in the same order, whatever the order of the panel.
let made = layout('server', [...core, ...minecraft].reverse(), { mods: 'Plugins' });
assert.equal(ids(made.tabs), 'config players worlds market versions server-list proxy game');
assert.deepEqual(made.tabs.slice(0, 4).map((one) => one.name), ['Settings', 'players', 'worlds', 'Plugins']);
assert.equal(ids(made.top), 'index schedules network users');
assert.equal(made.folds.map((fold) => fold.id).join(' '), 'server files');
// Nothing is lost and nothing stands twice.
const every = [...made.top, ...made.tabs, ...made.folds.flatMap((fold) => fold.items), ...made.away].map((one) => one.id).sort();
assert.deepEqual(every, [...core, ...minecraft].map((one) => one.id).sort());
// The tools of a game are its overview and come first.
assert.equal(layout('server', [...core, page('players', 'players'), page('rusttools', 'rusttools')]).tabs[0].name, 'Overview');
// A single page of a game is an entry with its own name.
made = layout('server', [...core, page('config', 'config', { label: 'Config' })]);
assert.equal(made.tabs.length, 0);
assert.equal(made.top[1].name, 'Config');
// What the owner arranged wins, in the tabs and in the groups.
made = layout('server', [...core, ...minecraft], { order: ['worlds', 'players', 'backups', 'files'] });
assert.equal(ids(made.tabs).startsWith('worlds players'), true);
assert.equal(ids(made.folds.find((fold) => fold.id === 'files').items).startsWith('backups files'), true);
// Plans is asked first, then the extension itself, then the table, then its words.
const at = (one, plans) => placeOf('server', one, plans).at;
assert.deepEqual(at(page('players', 'players'), { at: { group: 'people' } }), { group: 'people' });
assert.deepEqual(at(page('players', 'players', { group: 'Help' })), { group: 'help' });
assert.deepEqual(at(page('x', 'stranger', { group: 'Game / Mods' })), { tab: 'mods' });
assert.deepEqual(at(page('x', 'stranger', { group: 'Radio' })), { titled: 'Radio' });
assert.deepEqual(at(page('x', 'stranger', { english: 'Backup Manager' })), { group: 'files' });
assert.deepEqual(at(page('x', 'stranger', { english: 'Zebra' })), { group: 'other' });
assert.deepEqual(at(page('x', 'constructor', { english: 'Zebra', group: 'constructor' })), { titled: 'constructor' });
assert.equal(ids(layout('server', [...core, ...minecraft], { plans: { worlds: { at: { search: true } } } }).away), 'worlds');
// An entry of its own leaves the tabs; one that never was a tab stays in its group. The kind "more" says less than our table.
made = layout('server', [...core, ...minecraft, page('trash', 'trash')], { plans: { worlds: { at: { entry: true } }, trash: { at: { entry: true } }, motd: { at: { tab: 'more' } } } });
assert.equal(ids(made.top), 'index worlds schedules network users');
assert.equal(ids(made.folds.find((fold) => fold.id === 'files').items).includes('trash'), true);
assert.equal(made.tabs.find((one) => one.id === 'server-list').slot, 'list');
assert.equal(layout('server', [...core, ...minecraft], { plans: { worlds: { name: 'Maps', order: 1 } } }).tabs[0].name, 'Maps');
// The very answer of Plans, as its docs/for-extensions.md shows it.
const { plansOf, inList } = await import('../src/menu/plans.ts');
const look = { v: 1, game: 'rust', title: 'Rust', sorted: true, items: [{ id: 'players', place: 'tab', tab: 'players', name: 'Survivors', icon: 'users' }, { id: 'config', place: 'entry' }, { id: 'worlds', place: 'search' }, { id: 'motd', place: 'tab', tab: 'nonsense' }, null, { place: 'tab' }], hidden: ['market'] };
const told = (value) => plansOf({ meta: { extensions: { plans: { closed: [], look: value } } } });
assert.deepEqual([told(look).title, told(look).hidden], ['Rust', ['market']]);
made = layout('server', [...core, ...minecraft], { plans: told(look).said });
assert.deepEqual([made.tabs.find((one) => one.id === 'players').name, ids(made.away), ids(made.top).includes('config')], ['Survivors', 'worlds', true]);
for (const other of [undefined, null, { ...look, v: 2 }, { v: 1 }]) assert.deepEqual(told(other), { said: {}, hidden: [], title: null });
assert.deepEqual(plansOf(null).hidden, []);
// A menu that is one list follows Plans too: hidden and "search" are out, names and icons are the owner's, the panel's own pages stay in place.
const listed = [['console'], ['a', 'alerts'], ['files'], ['b', 'worlds'], ['c', 'trash'], ['d', 'config']].map(([id, extensionId = null]) => ({ id, extensionId, label: id, icon: null }));
const wishes = { said: { worlds: { order: 0, name: 'Maps', icon: 'star' }, alerts: { order: 1 }, config: { at: { search: true } } }, hidden: ['trash'], title: null };
assert.deepEqual(inList(listed, wishes).map((one) => one.name ?? one.id), ['console', 'Maps', 'files', 'a']);
assert.equal(inList(listed, wishes)[1].face, 'star');
assert.deepEqual(inList(listed, wishes, true).map(({ id }) => id), ['console', 'a', 'files', 'b']);
assert.equal(inList(listed, plansOf(null)).length, listed.length);
// Admin area.
assert.equal(layout('admin', ['index', 'activity', 'settings', 'users', 'locations', 'nodes', 'servers', 'databases', 'mounts', 'eggs', 'tags', 'api'].map((id) => page(id))).folds.map((fold) => fold.id).join(' '), 'servers machines games panel');

assert.equal(gameOf([], [null, 'ghcr.io/pterodactyl/yolks:java_21', 'java -jar paper.jar', 'My server']).name, 'Minecraft');
assert.equal(gameOf(['rusttools'], [null, null, null, 'Minecraft']).name, 'Rust');
assert.equal(gameOf(['cfxtools'], ['redm']).name, 'RedM');
assert.equal(gameOf([], [null, 'node:20', 'npm start', 'Bot']), null);
assert.equal(gameOf(['motd'], [null, 'java', 'java -jar server.jar']).name, 'Minecraft');
assert.equal(modsAre(['minecraft', 'fabric']), 'Mods');
assert.equal(modsAre(['minecraft', 'paper']), 'Plugins');

// The tabs of the tools of a game among its other pages.
const { join, since } = await import('../src/menu/join.ts');
const { tools, isOld } = await import('../src/menu/tools.ts');
assert.deepEqual([isOld('rusttools', '1.0.1'), isOld('rusttools', '1.0.2'), isOld('rusttools'), isOld('config', '0.1.0')], [true, false, true, false]);
const row = (tabs) => join(tabs, (one) => tools[one.extensionId]?.parts ?? []);
const rust = [...core, page('rusttools', 'rusttools', { label: 'Tools for Rust' }), page('config', 'config', { label: 'Config' }), page('players', 'players', { label: 'Players' }), page('market', 'market', { label: 'Market' }), page('game', 'eggs', { label: 'Switch Game' })];
assert.deepEqual(['terraria', 'palworld', 'factorio'].map((one) => [layout('server', [...core, page(one, one), page('config', 'config')]).tabs[0]?.id, gameOf([one], []).name]), [['terraria', 'Terraria'], ['palworld', 'Palworld'], ['factorio', 'Factorio']]);
// Tools from before their tabs had an address stand beside the game, not among its tabs: never two rows.
const older = layout('server', rust, { plans: { rusttools: { at: { entry: true } } } });
assert.deepEqual([older.tabs.some(({ id }) => id === 'rusttools'), older.top.some(({ id }) => id === 'rusttools'), older.tabs.length > 1], [false, true, true]);
assert.equal(row(layout('server', rust, { mods: 'Plugins' }).tabs).map(({ name }) => name).join(', '), 'Wipes, Settings, Config, People, Permissions, Players, Plugins, Market, Switch Game');
assert.equal(row(layout('server', rust, { mods: 'Plugins', order: ['game', 'rusttools', 'config'] }).tabs).map(({ name }) => name).slice(0, 3).join(', '), 'Switch Game, Wipes, Settings');
assert.deepEqual([since('1.0.10', '1.0.9'), since('1.0.1', '1.0.2'), since('2.0.0', '1.9.9'), since(undefined, '1.0.0'), since('1.0.2', '1.0.2')], [true, false, true, false, true]);

// Never two of one name in a row: every game with every general extension, in every language, with the names people see.
// labels.json: what the general extensions call their entry. Where they lie beside Roost, it has to be what they say now.
const { besides } = await import('../src/menu/tools.ts');
const { keyOf } = await import('../src/key.ts');
const labels = JSON.parse(readFileSync('scripts/labels.json', 'utf8'));
const php = (path) => Object.fromEntries([...readFileSync(path, 'utf8').matchAll(/^ {4}'(\w+)' => '((?:[^'\\]|\\.)*)',$/gm)].map(([, key, text]) => [key, text.replace(/\\(['\\])/g, '$1')]));
const files = Object.keys(labels), rows = {};
// These show themselves only where Java or Bedrock runs. The check also takes a panel where they are everywhere.
const java = ['worlds', 'versions', 'motd', 'network'];
for (const language of Object.keys(labels.config)) {
    const said = php(`resources/lang/${language}/ui.php`), t = (text) => said[keyOf(text)] ?? assert.fail(`${language}: "${text}"`);
    for (const id of files) {
        const own = `../${id}/resources/lang/${language}/ui.php`;
        if (existsSync(own)) assert.match(readFileSync(own, 'utf8'), new RegExp(`'menu' => (\\[\\s*'main' => )?'${labels[id][language].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`), `labels.json, ${id}, ${language}`);
    }
    for (const tool of [...Object.keys(tools), null]) for (const mods of ['Mods', 'Plugins', 'Mods and plugins']) for (const [who, may] of [['all', () => true], ['looks only', (part) => !part.needs && !part.any]]) for (const there of [files, files.filter((id) => !java.includes(id))]) {
        const pages = [...core, ...(tool ? [page(tool, tool)] : []), ...there.map((id) => page(id, id, { label: labels[id][language] }))];
        const tabs = layout('server', pages, { mods: t(mods) }).tabs.map((one) => ({ ...one, name: one.name === one.label || one.name === t(mods) ? one.name : t(one.name) }));
        const parts = (tool ? tools[tool].parts : []).filter(may).map((part) => ({ ...part, name: t(part.rare ? mods : part.name) }));
        const names = join(tabs, (one) => (one.extensionId === tool ? parts : []), t('Overview'), besides(tool, parts, tabs, t)).map(({ name }) => name);
        assert.deepEqual(names.filter((name, n) => names.findIndex((one) => one.toLowerCase() === name.toLowerCase()) !== n), [], `${tool}, ${language}, ${who}: ${names.join(', ')}`);
        if (tool) assert.ok(names.filter((name) => ['Mods', 'Plugins', 'Mods and plugins'].map(t).includes(name)).length <= 1, `${tool}, ${language}, ${who}: ${names.join(', ')}`);
        if (language === 'en' && who === 'all' && mods === (tool === 'rusttools' ? 'Plugins' : 'Mods') && there === (tool ? there : files) && (tool === null || there !== files)) rows[tool] = names.join(', ');
    }
}
if (process.argv.includes('--rows')) console.log(rows);
// What a person with all rights reads, in English. Whoever changes a name sees here what stands beside it.
delete rows.null;
assert.deepEqual(rows, {
    arktools: 'Overview, Rates, Settings, People, Who was here, Map, Saves and wipe, Mods, Market, Cluster, Switch Game',
    cfxtools: 'Overview, Settings files, People, Permissions, Who was here, Resources, Market, Versions, Ready made, Switch Game',
    rusttools: 'Wipes, Settings, Settings files, People, Permissions, Who was here, Plugins, Market, Switch Game',
    satisfactorytools: 'Overview, Settings, Settings files, Players, Saves, Wipes and copies, Mods, Server, Switch Game',
    zomboidtools: 'Overview, Sandbox rules, Settings, Players, Who was here, World reset, Mods, Market, Messages and restarts, Switch Game',
    terraria: 'Overview, Settings, Settings files, Players, Who was here, Worlds, Wipes and copies, Mods, Market, Version, Events and restarts, Switch Game',
    palworld: 'Overview, Settings, Settings files, Players, Worlds, Wipes and copies, Mods, Market, Version, Events and restarts, Switch Game',
    factorio: 'Overview, Settings, Settings files, Players, New map, Saves, Wipes and copies, Mods, Market, Version, Restarts, Switch Game',
});

// The search.
const best = (term, list) => list.map((names) => [score(term, names), names[0]]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0])[0]?.[1] ?? null;
const list = [['Files', 'folder upload'], ['File tools'], ['Backups', 'copy restore'], ['Backups Plus'], ['Databases', 'mysql'], ['اللاعبون', 'Players'], ['الإعدادات', 'Settings'], ['Einstellungen'], ['Sauvegardes'], ['Настройки'], ['备份', 'Backups'], ['Worlds', 'map seed']];
for (const [term, name] of [['files', 'Files'], ['fiels', 'Files'], ['bakups', 'Backups'], ['backup plus', 'Backups Plus'], ['mysql', 'Databases'], ['players', 'اللاعبون'], ['لاعبون', 'اللاعبون'], ['لاعبين', 'اللاعبون'], ['اعدادات', 'الإعدادات'], ['einstelungen', 'Einstellungen'], ['настройка', 'Настройки'], ['备份', '备份'], ['wrlds', 'Worlds'], ['qqqq', null], ['dat', 'Databases'], ['  ', null]])
    assert.equal(best(term, list), name, `"${term}"`);
assert.equal(wrong('abcd', 'abdc', 2), 1);

// The small row: a page keeps its place, a new one takes the place of the one not used for longest.
assert.deepEqual(inRow(['a', 'b', 'c', 'd'], ['d', 'a', 'c', 'b'], 'e'), ['a', 'e', 'c', 'd']);
assert.deepEqual(inRow(['a', 'b'], [], 'a'), ['a', 'b']);
assert.deepEqual(used(['a', 'b'], 'b'), ['b', 'a']);

const code = 'var f=e({setup({screens:e}){e.register(`mine`,()=>d(()=>import(`./chunk.Mine.Dj-x.js`).then(e=>e),[],import.meta.url)),e.register(`one`,x),e.register("two",()=>import("./chunk.Two.js"))}})';
assert.equal(fileOf(code, 'mine'), './chunk.Mine.Dj-x.js');
assert.equal(fileOf(code, 'one'), null);
assert.equal(fileOf(code, 'two'), './chunk.Two.js');
assert.equal(fileOf(code, 'three'), null);

for (const folder of process.argv.slice(2)) {
    const file = `${folder}/extension.json`;
    if (!existsSync(file)) continue;
    const { id, ui } = JSON.parse(readFileSync(file, 'utf8'));
    for (const screen of ui?.screens ?? []) if (screen.nav && (screen.area === 'server' || screen.area === 'admin') && !screen.parent) {
        const place = placeOf(screen.area, page(screen.path, id, { english: screen.nav.label, group: screen.nav.group ?? null }));
        if (place.at.group === 'other') console.log(`${id}: ${screen.area} page "${screen.nav.label}" has no place`);
        const client = `${folder}/dist/client.js`;
        if (existsSync(client) && !fileOf(readFileSync(client, 'utf8'), screen.id)) console.log(`${id}: the file of "${screen.id}" is not found`);
    }
}
console.log('menu, search and loading ahead are as they should be');
