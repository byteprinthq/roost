// Writes extension.json, php/settings.json and src/colors.css from src/palette.ts, and stops when text in a palette would be hard to read.
// Run: node --experimental-strip-types scripts/manifest.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// The files under src leave the ending of a file name out, as Vite does.
registerHooks({ resolve: (name, from, next) => next(/^\.\.?\//.test(name) && !/\.\w+$/.test(name) ? `${name}.ts` : name, from) });
const { colors, contrast, inks, mix, names, presets, textOn, under, worldColors } = await import('../src/palette.ts');
const { designs } = await import('../src/designer/designs.ts');
const { scenes } = await import('../src/world/draw.ts');
const { fonts, stack } = await import('../src/type.ts');

const VERSION = '2.4.0';
const root = new URL('../', import.meta.url);
const bad = [];
for (const { id, recipe } of [...presets, ...designs])
    for (const [scheme, c] of Object.entries(mix(recipe))) {
        for (const ink of ['text', 'quiet', 'mark', 'running', 'waiting', 'danger', 'frame'])
            for (const on of under) if (contrast(c[ink], c[on]) < (ink === 'frame' ? 3 : 4.5)) bad.push(`${id} ${scheme}: ${ink} on ${on} ${contrast(c[ink], c[on]).toFixed(2)}`);
        for (const face of ['primary', 'running', 'waiting', 'danger', 'mark']) if (contrast(c[face], textOn(c[face])) < 4.5) bad.push(`${id} ${scheme}: text on ${face}`);
        if (contrast(c.consoleText, c.console) < 7) bad.push(`${id} ${scheme}: console`);
    }
if (bad.length) {
    console.error(bad.join('\n'));
    process.exit(1);
}

const select = (label, tab, options, more = {}) => ({ type: 'select', label, tab, options, default: Object.keys(options)[0], ...more });
const number = (label, tab, value, [min, max, step], unit, more = {}) => ({ type: 'number', label, tab, default: value, min, max, step, ...(unit ? { unit } : {}), ...more });
const text = (label, tab, maxLength, more = {}) => ({ type: 'text', label, tab, maxLength, default: '', ...more });
const toggle = (label, tab, value, more = {}) => ({ type: 'toggle', label, tab, default: value, ...more });
const image = (label, tab, token) => ({ type: 'image', label, tab, token });
const big = (word) => word[0].toUpperCase() + word.slice(1);

/** The fonts for text, headlines or the console, with what the old choices are called. */
const typed = (use, first, skip = []) => ({ ...first, ...Object.fromEntries(Object.entries(fonts).filter(([id, one]) => (!use || one.good.split(' ').includes(use)) && !skip.includes(id) && !(id in first)).map(([id, one]) => [id, one.label])) });

const spots = { tl: 'Top left', tc: 'Top', tr: 'Top right', ml: 'Left', mc: 'Middle', mr: 'Right', bl: 'Bottom left', bc: 'Bottom', br: 'Bottom right' };

const s = {};
const start = mix(presets[0].recipe);
let css = '/* Written by scripts/manifest.mjs. What stands behind a comma is what a panel shows before anybody chose a colour. */\n';
for (const scheme of ['dark', 'light']) {
    css += `.${scheme} {\n`;
    for (const name of names) {
        const token = `--roost-${scheme}-${name.toLowerCase()}`;
        s[scheme + big(name)] = { type: 'color', label: colors[name][0], tab: `${big(scheme)} colours`, default: start[scheme][name], token };
        css += `    --c-${name.toLowerCase()}: var(${token}, ${start[scheme][name]});\n`;
    }
    css += '}\n';
}
for (const scene of Object.keys(scenes)) {
    css += `[data-scene='${scene}'] {\n`;
    Object.keys(inks).forEach((ink, i) => {
        const token = `--world-${scene}-${ink}`;
        s[`world${big(scene)}${big(ink)}`] = { type: 'color', label: `${scenes[scene]}, ${inks[ink].toLowerCase()}`, tab: 'World colours', default: worldColors[scene][i], token };
        css += `    --w-${ink}: var(${token}, ${worldColors[scene][i]});\n`;
    });
    css += '}\n';
}
// The slow life of a world, by the word src/world/pen.ts gives a shape: src/world/World.tsx turns it on, so it costs little.
const life = {
    drift: ['46s ease-in-out infinite alternate', 'to { translate: 34px; }'],
    bob: ['6s ease-in-out infinite alternate', 'to { translate: 0 -4px; }'],
    blink: ['4.5s ease-in-out infinite alternate', 'to { opacity: 0.4; }'],
    fly: ['14s ease-in-out infinite alternate', 'to { translate: 22px -7px; }'],
    ride: ['110s linear infinite', '49.99% { translate: calc(var(--wide) * 1px); } 50% { translate: calc(var(--wide) * -1px); }'],
    rise: ['11s linear infinite', '80% { translate: 0 -52px; opacity: 0; } 81% { translate: 0 18px; opacity: 0; }'],
    sway: ['7s ease-in-out infinite alternate', 'to { translate: 5px; }'],
    turn: ['48s linear infinite', 'to { rotate: 360deg; }'],
};
css += `@media (prefers-reduced-motion: no-preference) {\n    :root:not([data-roost-motion='none']) .roost-world [data-move] {\n        animation: var(--moves) paused;\n        transform-box: fill-box;\n        transform-origin: center;\n    }\n}\n`;
for (const [name, [time, frames]] of Object.entries(life)) css += `[data-move='${name}'] {\n    --moves: world-${name} ${time};\n}\n@keyframes world-${name} {\n    ${frames}\n}\n`;
Object.assign(s, {
    worldNight: { type: 'color', label: 'Night', tab: 'Worlds', default: '#0d1122', token: '--world-night' },
    worldMoon: { type: 'color', label: 'Moon', tab: 'Worlds', default: '#cdd6ea', token: '--world-moon' },
    worldLook: select('Colours of the worlds', 'Worlds', { own: 'Of each world', palette: 'Of the palette' }, { attribute: 'data-roost-worlds' }),
    worldElse: select('World when the game is not known', 'Worlds', { own: 'Another one for each server', ...scenes }),
    night: toggle('Night while a server is off', 'Worlds', true),
    worldSoft: number('Softer in the dark look', 'Worlds', 10, [0, 50, 5], '%', { token: '--world-soft' }),
    servers: select('Servers as', 'Servers', { tiles: 'Tiles', rows: 'Wide rows', split: 'One large, a list beside it', table: 'Table', list: 'List without pictures' }),
    card: select('Tile', 'Servers', { under: 'Words under the picture', poster: 'Poster' }),
    stage: toggle('Large picture of the chosen server', 'Servers', true, { help: 'On big screens, above the tiles.' }),
    tileSize: number('Size of a tile', 'Servers', 17, [13, 28, 1], 'rem', { token: '--roost-tile' }),
    tileGap: number('Space between tiles', 'Servers', 1.4, [0.5, 3, 0.1], 'rem', { token: '--roost-gap' }),
    stageHeight: number('Height of the large picture', 'Servers', 21, [16, 34, 1], 'rem', { token: '--roost-stage' }),
    headHeight: number('Height of the picture on server pages', 'Servers', 13, [9, 26, 1], 'rem', { token: '--roost-head' }),
    head: select('Top of server pages', 'Servers', { plate: 'Name on the picture', bar: 'Bar under the picture', slim: 'Low, without a picture' }),
    meters: select('How full', 'Servers', { blocks: 'Blocks', bar: 'Bar', ring: 'Ring', line: 'Last minutes', none: 'Words only' }, { attribute: 'data-roost-meters' }),
    amounts: select('Numbers say', 'Servers', { used: 'What is used', of: 'Used, and how much there is', share: 'Percent' }),
    showAddress: toggle('Address', 'Servers', true),
    showCpu: toggle('CPU', 'Servers', true),
    showMemory: toggle('Memory', 'Servers', true),
    showDisk: toggle('Disk', 'Servers', true),
    showNetwork: toggle('Traffic', 'Servers', false),
    showUptime: toggle('Running for', 'Servers', false),
    showNode: toggle('Machine', 'Servers', false),
    showDescription: toggle('Description', 'Servers', false),
    rowPicture: toggle('Small pictures', 'Servers', true),
    listColumns: number('Beside each other', 'Servers', 2, [1, 4, 1]),
    folders: select('Who makes them', 'Servers', { none: 'None', owner: 'Yours, for everybody', person: 'Everybody makes their own' }),
    menu: select('Menu', 'Menu', { rail: 'Icons only', tiles: 'Tiles, two beside each other', stack: 'Tiles, one below the other', wide: 'List', top: 'On top' }),
    focus: toggle('On a server, in the account and in the admin area, show only what belongs there', 'Menu', true, { help: 'An arrow leads back to all servers.' }),
    menuKey: number('Size of the entries', 'Menu', 3, [2.25, 4.5, 0.25], 'rem', { token: '--roost-menu-key' }),
    menuIcon: number('Size of the icons', 'Menu', 1.35, [1, 2.25, 0.05], 'rem', { token: '--roost-menu-icon' }),
    menuGap: number('Space between the entries', 'Menu', 0.4, [0, 1, 0.1], 'rem', { token: '--roost-menu-gap' }),
    menuAs: select('Many entries', 'Menu', { fitting: 'In groups, or as you ordered them', groups: 'Always in groups', list: 'One list' }, { help: 'On a server the pages of its game stand behind one entry, as tabs. A menu with few entries needs no groups.' }),
    menuFace: select('Entries', 'Menu', { keys: 'As keys', plain: 'Without a face' }, { attribute: 'data-roost-menuface' }),
    menuFloat: toggle('Menu with space around it', 'Menu', false, { attribute: 'data-roost-float' }),
    side: select('Side', 'Menu', { left: 'Left', right: 'Right' }, { attribute: 'data-roost-side' }),
    mark: select('Open entry', 'Menu', { fill: 'Filled', frame: 'Framed', text: 'Colour only' }, { attribute: 'data-roost-mark' }),
    icons: select('Icons', 'Menu', { regular: 'Regular', thin: 'Thin', bold: 'Bold' }, { attribute: 'data-roost-icons' }),
    logo: image('Logo', 'Menu', '--brand-logo'),
    logoHeight: number('Logo height', 'Menu', 32, [20, 64, 4], 'px', { token: '--roost-logo-height' }),
    depth: select('Tiles and buttons', 'Layout', { keys: 'Keys with an edge', line: 'A line around', flat: 'Flat' }, { attribute: 'data-roost-depth' }),
    edge: number('Height of the edge', 'Layout', 3, [1, 7, 1], 'px', { token: '--roost-edge', help: 'For keys with an edge.' }),
    size: number('Size of everything', 'Layout', 100, [85, 125, 5], '%', { token: '--roost-size' }),
    corners: number('Round corners', 'Layout', 0.625, [0.25, 1.25, 0.125], 'rem', { token: '--radius' }),
    frame: number('Frame around what you are on', 'Layout', 3, [1, 6, 1], 'px', { token: '--roost-frame' }),
    density: select('Spacing', 'Layout', { comfortable: 'Comfortable', compact: 'Compact' }, { attribute: 'data-roost-density' }),
    width: select('Page width', 'Layout', { normal: 'Normal', narrow: 'Narrow', full: 'Full' }, { attribute: 'data-roost-width' }),
    font: select('Text', 'Type', typed('text', { rubik: 'Rubik', panel: "The panel's own", system: 'Of the device', mono: 'Typewriter' }), { attribute: 'data-roost-font' }),
    headline: select('Headlines', 'Type', typed('head', { same: 'Like the text', outfit: 'Outfit', slanted: 'Montserrat, slanted', mono: 'Space Mono' }, ['montserrat', 'spacemono', 'rubik']), { attribute: 'data-roost-headline' }),
    numberFont: select('Numbers', 'Type', typed('head', { same: 'Like the text' }, ['montserrat', 'cinzel', 'rubik']), { attribute: 'data-roost-numbers' }),
    consoleFont: select('Console', 'Type', typed('mono', { usual: "The panel's own" }), { attribute: 'data-roost-console' }),
    textWeight: number('Weight of the text', 'Type', 400, [300, 600, 50], undefined, { token: '--roost-weight' }),
    textLine: number('Height of a line', 'Type', 1, [0.8, 1.5, 0.05], undefined, { token: '--roost-line' }),
    textSpacing: number('Space between letters', 'Type', 0, [-0.5, 2, 0.1], 'px', { token: '--roost-letters' }),
    headSize: number('Size of headlines', 'Type', 100, [70, 200, 5], '%', { token: '--roost-head-size' }),
    headWeight: number('Weight of headlines', 'Type', 700, [300, 900, 50], undefined, { token: '--roost-head-weight' }),
    headWidth: number('Width of the letters', 'Type', 100, [62, 125, 1], '%', { token: '--roost-head-width', help: 'Archivo can do this, and an own font that has widths.' }),
    headSpacing: number('Space between their letters', 'Type', 0, [-2, 8, 0.25], 'px', { token: '--roost-head-letters' }),
    headCase: select('Capitals', 'Type', { none: 'As written', uppercase: 'All large' }, { attribute: 'data-roost-headcase' }),
    files: select('Files', 'Layout', { grid: 'Tiles', list: 'List' }, { help: 'Everybody can switch for themselves.' }),
    motion: select('Movement', 'Layout', { calm: 'Calm', lively: 'Lively', none: 'None' }, { attribute: 'data-roost-motion', help: 'Whoever turned movement off on their device sees none.' }),
    footer: text('Line at the bottom', 'Layout', 120, { help: "Empty shows the panel's own line only." }),
    pattern: select('Pattern', 'Background', { none: 'None', squares: 'Squares', grid: 'Grid', dots: 'Dots', lines: 'Lines', waves: 'Waves' }, { attribute: 'data-roost-pattern' }),
    patternStrength: number('Strength', 'Background', 5, [2, 30, 1], '%', { token: '--roost-pattern-strength' }),
    picture: image('Picture', 'Background', '--roost-picture'),
    pictureDim: number('Cover the picture', 'Background', 80, [0, 95, 5], '%', { token: '--roost-picture-dim', help: 'How much of the page colour lies over it, so text stays readable.' }),
    signin: select('Page', 'Sign-in', { side: 'Picture beside the form', middle: 'Picture behind everything' }),
    signinForm: select('Place of the form', 'Sign-in', spots, { default: 'mr' }),
    signinWords: select('Place of the words', 'Sign-in', { ...spots, form: 'Above the form', none: 'Nowhere' }, { default: 'bl' }),
    signinFace: select('Form', 'Sign-in', { box: 'On a tile', bare: 'Only the fields' }, { help: 'Behind a picture it always stands on a tile, so it stays readable.' }),
    signinWidth: number('Width of the form', 'Sign-in', 27, [20, 38, 1], 'rem', { token: '--roost-signin-width' }),
    signinSplit: number('Width of the picture', 'Sign-in', 56, [30, 72, 2], '%', { token: '--roost-signin-split', help: 'When it stands beside the form.' }),
    signinSize: number('Size of the title', 'Sign-in', 2.25, [1.25, 6, 0.25], 'rem', { token: '--roost-signin-title' }),
    signinPlate: toggle('Words on a plate', 'Sign-in', true),
    signinMood: select('Time in the world', 'Sign-in', { day: 'Day', dawn: 'Dawn', night: 'Night' }),
    signinDim: number('Cover the picture', 'Sign-in', 0, [0, 80, 5], '%', { token: '--roost-signin-dim' }),
    signinWorld: select('World', 'Sign-in', { ...scenes }, { default: 'fjord' }),
    signinTitle: text('Title', 'Sign-in', 60, { help: "Empty shows the panel's name." }),
    signinText: text('Text', 'Sign-in', 200),
    signinHello: text('Title of the form', 'Sign-in', 40, { help: 'Empty shows "Sign in".' }),
    signinButton: text('Word on the button', 'Sign-in', 30, { help: 'Empty shows "Sign in".' }),
    signinPicture: image('Own picture instead of the world', 'Sign-in', '--roost-signin-picture'),
    ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => String(i + 1).padStart(2, '0')).map((n) => [`shot${n}`, image(`Picture ${n}`, 'Pictures', `--roost-shot-${n}`)])),
    windows: toggle('Floating windows', 'Tools', true),
    shortcuts: toggle('Keyboard shortcuts', 'Tools', true),
});
// Every design only uses settings and values there are.
const wrong = designs.flatMap(({ id, settings }) =>
    Object.entries(settings).filter(([key, value]) => {
        const one = s[key];
        return !one || (one.options ? !(value in one.options) : one.type === 'number' ? value < one.min || value > one.max || Math.abs((value - one.min) / one.step - Math.round((value - one.min) / one.step)) > 1e-6 : typeof value !== 'boolean');
    }).map(([key, value]) => `${id}: ${key} ${value}`)
);
if (wrong.length) {
    console.error(wrong.join('\n'));
    process.exit(1);
}
writeFileSync(new URL('src/colors.css', root), css);
// Our own list, not theme.settings of extension.json: the panel checks every entry there on every request of everybody,
// which took 0.3 to 0.6 seconds for these. php/Look.php puts the values into the page as the panel would.
const taken = new Map();
for (const [key, { token, attribute }] of Object.entries(s))
    for (const target of [token, attribute].filter(Boolean)) {
        if (taken.has(target)) throw new Error(`${key} and ${taken.get(target)} both write ${target}`);
        taken.set(target, key);
    }
writeFileSync(new URL('php/settings.json', root), `${JSON.stringify(s, null, 2)}\n`);
writeFileSync(new URL('php/scenes.json', root), `${JSON.stringify(Object.keys(scenes))}\n`);

// The fonts and the choices for them.
const ranges = Object.fromEntries([...readFileSync(new URL('src/fonts.css', root), 'utf8').matchAll(/rubik-(cyrillic|latin)-400-normal[^;]+;\s*unicode-range: ([^;]+);/g)].map(([, name, range]) => [name, range]));
let type = '/* Written by scripts/manifest.mjs from src/type.ts. The licences are in src/fonts. */\n';
for (const { family, files, weights, cyrillic, wide } of Object.values(fonts).filter((one) => one.files))
    for (const weight of weights.split(','))
        for (const part of cyrillic ? ['cyrillic', 'latin'] : ['latin']) {
            const file = `${files.replace('*', part).replace('%', weight)}-normal.woff2`;
            if (!existsSync(new URL(`src/.fonts/${file}`, root))) throw new Error(`${file} is missing`);
            type += `@font-face {\n    font-family: '${family}';\n    font-weight: ${weight};\n${wide ? '    font-stretch: 62% 125%;\n' : ''}    font-display: swap;\n    src: url('./.fonts/${file}') format('woff2');\n    unicode-range: ${ranges[part]};\n}\n`;
        }
const choose = (setting, token, old = {}) => {
    for (const id of Object.keys(s[setting].options)) {
        const font = old[id] ?? id;
        if (fonts[font]) type += `[${s[setting].attribute}='${id}'] {\n    ${token}: ${stack(font)};\n${fonts[font].slanted ? '    --head-style: italic;\n' : ''}}\n`;
    }
};
choose('font', '--font-sans');
choose('headline', '--head', { slanted: 'montserrat', mono: 'spacemono' });
choose('numberFont', '--num');
choose('consoleFont', '--font-mono');
writeFileSync(new URL('src/type.css', root), type);
// What a part can be written with is the same list.
const details = JSON.parse(readFileSync(new URL('php/details.json', root), 'utf8'));
if (Object.keys(details.font.options).filter((id) => !['text', 'head', 'num', 'mono'].includes(id)).join() !== Object.keys(fonts).join()) throw new Error('php/details.json has other fonts than src/type.ts');
writeFileSync(
    new URL('extension.json', root),
    `${JSON.stringify(
        {
            id: 'roost',
            type: 'theme',
            name: 'Roost',
            version: VERSION,
            author: 'Zrzur',
            icon: 'gamepad-2',
            description: 'Every server is a world of its own. A game look for the whole panel, with every colour in your hands.',
            provider: 'Roost\\RoostProvider',
            autoload: { 'Roost\\': 'php/' },
            requires: { panel: '^2.0', php: '^8.3', sdk: '^2.0' },
            ui: { entry: 'dist/client.js', screens: [{ id: 'designer', area: 'admin', path: 'roost', nav: { label: 'Loupe', icon: 'scan-search', order: 900 } }] },
            theme: { stylesheet: 'dist/theme.css', schemes: ['dark', 'light'] },
        },
        null,
        2
    )}\n`
);
console.log(Object.keys(s).length, 'settings,', Object.values(s).filter((one) => one.type === 'color').length, 'of them colours,', presets.length, 'palettes, all readable');
