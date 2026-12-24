// The words of Roost in all languages. Run: node --experimental-strip-types scripts/words.mjs
// Collects every text of the code and of the settings, writes resources/lang/en/ui.php, and checks the other languages: nothing
// missing, nothing left over, the values in a text not lost, every form a language needs for numbers.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { keyOf } from '../src/key.ts';

const texts = new Map(); // key -> { text, one, from }
const problems = [];
const add = (text, from, one) => {
    if (!text || !/\p{L}/u.test(text)) return;
    const key = keyOf(text);
    const known = texts.get(key);
    if (known && known.text !== text) problems.push(`Two texts have the name ${key}: "${known.text}" and "${text}"`);
    texts.set(key, { text, one: one ?? known?.one, from: known?.from ?? from });
};
const plain = (quoted) => Function(`return ${quoted}`)();
const string = String.raw`'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"`;
for (const file of readdirSync('src', { recursive: true }).map((one) => one.replaceAll('\\', '/')).filter((one) => /\.tsx?$/.test(one))) {
    const code = readFileSync(`src/${file}`, 'utf8');
    for (const [, text] of code.matchAll(new RegExp(String.raw`\b[tw]\(\s*(${string})`, 'g'))) add(plain(text), file);
    for (const [, text, one] of code.matchAll(new RegExp(String.raw`\bt\(\s*(${string}),\s*\{[^{}]*\bcount\b[^{}]*\},\s*(${string})`, 'g'))) add(plain(text), file, plain(one));
}
// What PHP answers when something cannot be, see src/designer/why.ts.
for (const file of readdirSync('php').filter((one) => one.endsWith('.php')))
    for (const [, text] of readFileSync(`php/${file}`, 'utf8').matchAll(/(?:refuse\(|add\('\w+', |422, )['"]([^'"]+)['"]/g)) add(text.replace(/\$\w+/, '{{number}}'), `php/${file}`);
const fontNames = new Set([...readFileSync('src/type.ts', 'utf8').matchAll(/(?:name|label): '([^']+)'/g)].map(([, name]) => name).filter((name) => !name.startsWith('Your font') && !name.includes(', ')));
const settings = (thing) => {
    if (!thing || typeof thing !== 'object') return;
    // Names of fonts stay names, and the colours of the worlds are called by their second half in the studio.
    if (typeof thing.type === 'string' && typeof thing.label === 'string') (thing.tab === 'World colours' ? [] : [thing.label, thing.help, ...Object.values(thing.options ?? {})])
        .filter((text) => !fontNames.has(text)).forEach((text) => add(text, 'settings.json'));
    else Object.values(thing).forEach(settings);
};
const manifest = JSON.parse(readFileSync('extension.json', 'utf8'));
settings(JSON.parse(readFileSync('php/settings.json', 'utf8')));
// An extension for languages shows these two in its own pages.
texts.set('menu', { text: 'Loupe', from: 'extension.json' }).set('description', { text: manifest.description, from: 'extension.json' });
for (const { label, group, options = {} } of Object.values(JSON.parse(readFileSync('php/details.json', 'utf8')))) [label, group, ...Object.values(options)].filter((text) => !fontNames.has(text)).forEach((text) => add(text, 'details.json'));
// What the panel's own parts are called in the studio, see nameOf in src/designer/parts.ts, and its entries in the menu.
for (const name of ['Alert', 'Avatar', 'Badge', 'Button', 'Card', 'Chart card', 'Checkbox', 'Code', 'Dropdown menu', 'Empty', 'Input', 'Label', 'New button', 'Page footer', 'Page heading', 'Progress bar', 'Select', 'Switch', 'Table', 'Text area', 'Dashboard', 'Account Settings', 'API Credentials', 'SSH Keys', 'Overview', 'Locations', 'Nodes', 'Database Hosts', 'Mounts', 'Eggs', 'Tags', 'API Keys', 'Extensions', 'Open Admin Area', 'Actions', 'Body', 'Cell', 'Content', 'Control', 'Description', 'Head', 'Header', 'Header cell', 'Header row', 'Icon', 'Indicator', 'Legend', 'Link', 'Media', 'Row', 'Scroller', 'Text', 'Thumb', 'Title', 'Trigger']) add(name, 'the panel');

const inPhp = (text) => `'${text.replace(/\{\{(\w+)\}\}/g, ':$1').replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const file = (lines) => `<?php\n\nreturn [\n${lines.map(([key, text]) => `    '${key}' => ${inPhp(text)},`).join('\n')}\n];\n`;
const read = (path) => new Map([...readFileSync(path, 'utf8').matchAll(/^ {4}'(\w+)' => '((?:[^'\\]|\\.)*)',$/gm)].map(([, key, text]) => [key, text.replace(/\\(['\\])/g, '$1')]));
const sorted = [...texts].sort(([a], [b]) => (a < b ? -1 : 1));
mkdirSync('resources/lang/en', { recursive: true });
writeFileSync('resources/lang/en/ui.php', file(sorted.flatMap(([key, { text, one }]) => (one ? [[key, text], [`${key}_one`, one]] : [[key, text]]))));

const names = (text) => (text.match(/:[a-z]+\b/g) ?? []).sort().join();
for (const language of ['ar', 'de', 'fr', 'es', 'ru', 'zh', 'zh-Hans']) {
    let words = new Map();
    try {
        words = read(`resources/lang/${language}/ui.php`);
    } catch {}
    const forms = new Intl.PluralRules(language).resolvedOptions().pluralCategories.filter((one) => one !== 'other' && !(one === 'many' && ['es', 'fr'].includes(language)));
    const wanted = new Set();
    for (const [key, { text, one, from }] of sorted) {
        wanted.add(key);
        const said = words.get(key);
        if (!said?.trim()) problems.push(`${language}: ${key} is missing (${from}: ${text})`);
        else if (names(said) !== names(text.replace(/\{\{(\w+)\}\}/g, ':$1'))) problems.push(`${language}: ${key} has other values in it than English`);
        if (one) for (const form of forms) if (wanted.add(`${key}_${form}`) && !words.get(`${key}_${form}`)?.trim()) problems.push(`${language}: ${key}_${form} is missing`);
    }
    for (const [key, text] of words) {
        if (!wanted.has(key)) problems.push(`${language}: ${key} is not used any more`);
        if (/[—→]| · /.test(text)) problems.push(`${language}: ${key} holds a dash, arrow or dot we do not use`);
    }
}
problems.slice(0, 40).forEach((one) => console.error(one));
console.log(problems.length ? `${texts.size} texts, ${problems.length} to fix` : `${texts.size} texts in 7 languages`);
process.exitCode = problems.length ? 1 : 0;
