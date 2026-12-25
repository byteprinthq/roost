// Loupe by hand, after the update: change, save, reload, another person, undo, versions, a ready design, a file out and in,
// and requests made by hand that have to be refused. node studio.mjs <url> <panel container> <settings.json> <out folder>
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { browser, wait } from './chrome.mjs';

const [base, panel, list, outArg] = process.argv.slice(2);
const out = resolve(outArg);
mkdirSync(out, { recursive: true });
const settings = JSON.parse(readFileSync(list, 'utf8'));
let wrong = 0, checks = 0;
const is = (name, got, want) => {
    checks++;
    if (JSON.stringify(got) !== JSON.stringify(want)) wrong++, console.log('WRONG', name, 'got', JSON.stringify(got), 'want', JSON.stringify(want));
    else console.log('ok', name);
};

const admin = await browser();
const { send, run } = admin;
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await admin.signIn(base);
const until = async (expression, what, times = 60) => {
    for (let i = 0; i < times; i++) {
        if (await run(expression).catch(() => false)) return true;
        await wait(500);
    }
    throw new Error(`Never: ${what}`);
};
const frame = `document.querySelector('iframe[name^="roost-preview"]')?.contentDocument`;
const studio = async () => {
    await send('Page.navigate', { url: `${base}/panel/roost` });
    await until(`!!document.querySelector('.roost-studio-nav') && (${frame}?.getElementById('app')?.innerText.length ?? 0) > 10`, 'the studio');
    await wait(1500);
};
const section = async (label) => {
    await run(`[...document.querySelectorAll('.roost-studio-nav button')].find((b) => b.innerText.trim() === ${JSON.stringify(label)}).click()`);
    await wait(800);
};
/** Sets an input the way typing does, so that React hears it. */
const type = (selector, value) => run(`(() => { const e = ${selector}; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(String(value))}); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
const press = (selector) => run(`(() => { ${selector}.click(); return true; })()`);
const button = (text) => `[...document.querySelectorAll('.roost-studio button')].find((b) => b.innerText.trim() === ${JSON.stringify(text)} || b.getAttribute('aria-label') === ${JSON.stringify(text)})`;
const save = async () => {
    await press(button('Save for everybody'));
    await until(`document.body.innerText.includes('Everything is saved.')`, 'saved');
    await wait(2000);
};
const values = () => run(`fetch('/?x=' + Math.random()).then((r) => r.text()).then((html) => JSON.parse(html.match(/window.SiteConfiguration = (.*);/)[1]).theme.settings)`);
const pick = (all, keys) => Object.fromEntries(keys.map((key) => [key, all[key]]));
const file = async (selector, path) => {
    // Made in the page, because the browser may run on another machine.
    const type = path.endsWith('.json') ? 'application/json' : 'image/png';
    await run(`(() => { const all = new DataTransfer(); all.items.add(new File([Uint8Array.from(atob('${readFileSync(path).toString('base64')}'), (one) => one.charCodeAt(0))], '${path.split(/[\\/]/).pop()}', { type: '${type}' })); const input = ${selector}; input.files = all.files; input.dispatchEvent(new Event('change', { bubbles: true })); })()`);
};

const start = await values();
is('all values reach the page', Object.keys(start).length, Object.keys(settings).length);
await studio();
writeFileSync(`${out}/studio.png`, await admin.shot());

// A colour, a select, a number, a toggle and a picture.
// Another colour than the panel has: a value that does not change is no draft.
const changed = { darkBackground: start.darkBackground === '#123456' ? '#123457' : '#123456', side: Object.keys(settings.side.options).find((o) => o !== start.side), menuGap: start.menuGap === settings.menuGap.min ? settings.menuGap.max : settings.menuGap.min, menuFloat: !start.menuFloat };
await section('Colours');
await until(`!!document.querySelector('input[aria-label="${settings.darkBackground.label}, as text"]')`, 'the colour field', 10).catch(async () => { console.log(await run(`[...document.querySelectorAll('.roost-studio input')].slice(0, 20).map((i) => i.getAttribute('aria-label'))`)); });
await type(`document.querySelector('input[aria-label="${settings.darkBackground.label}, as text"]')`, changed.darkBackground);
await section('Menu');
await press(`[...document.querySelectorAll('.roost-studio fieldset')].find((f) => f.querySelector('legend')?.innerText === ${JSON.stringify(settings.side.label)}).querySelector('input[value="${changed.side}"]')`);
await type(`document.getElementById([...document.querySelectorAll('.roost-studio label')].find((l) => l.innerText.startsWith(${JSON.stringify(settings.menuGap.label)})).htmlFor)`, changed.menuGap);
const toggle = `(() => { const all = [...document.querySelectorAll('.roost-studio [role=switch], .roost-studio input[type=checkbox]')]; return all.find((s) => { let e = s; for (let i = 0; i < 3 && e; i++, e = e.parentElement) if (e.innerText?.trim() === ${JSON.stringify(settings.menuFloat.label)}) return true; return false; }); })()`;
await press(toggle);
await wait(1500);
// The draft: the preview shows it, everybody else does not, and it survives a reload.
await until(`${frame}.documentElement.style.getPropertyValue('--roost-dark-background') === '${changed.darkBackground}' && ${frame}.documentElement.getAttribute('data-roost-float') === '${changed.menuFloat}'`, 'the draft in the preview', 30).catch(() => 0);
is('preview shows the draft colour', await run(`${frame}.documentElement.style.getPropertyValue('--roost-dark-background')`), changed.darkBackground);
is('preview shows the draft attribute', await run(`${frame}.documentElement.getAttribute('data-roost-float')`), String(changed.menuFloat));
is('nothing is saved yet', pick(await values(), Object.keys(changed)), pick(start, Object.keys(changed)));
await run(`onbeforeunload = null; addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true)`);
await studio();
is('the draft survives a reload', await run(`${frame}.documentElement.style.getPropertyValue('--roost-dark-background')`), changed.darkBackground);
// Undo starts anew after a reload: change once more, take it back.
await section('Menu');
await press(toggle);
await wait(900);
await press(button('Undo'));
await wait(900);
is('undo takes one change back', await run(`${frame}.documentElement.getAttribute('data-roost-float')`), String(changed.menuFloat));
await save();
is('save', pick(await values(), Object.keys(changed)), changed);

// A picture goes to the panel as soon as it is chosen.
const png = resolve(out, 'logo.svg');
writeFileSync(png, '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="24"><rect width="80" height="24" fill="#c33"/></svg>');
await section('Menu');
const input = `[...document.querySelectorAll('.roost-studio input[type=file]')].find((i) => i.parentElement.parentElement.querySelector('p')?.innerText === ${JSON.stringify(settings.logo.label)})`;
const replaced = async (before) => {
    await file(input, png);
    let now = before;
    for (let i = 0; i < 60 && now === before; i++) await wait(500), (now = (await values()).logo);
    return now;
};
// Without a picture there is nothing that could be gone: fetch(null) asks for a page of the panel and gets 200.
const was = start.logo || (await replaced(start.logo));
is('there is a picture to replace', /^\/extension-files\/roost\//.test(was) && (await run(`fetch(${JSON.stringify(was)}, { cache: 'no-store' }).then((r) => r.status)`)), 200);
if (!start.logo) await wait(1500);
const logo = await replaced(was);
is('a new picture is saved', logo !== was && /^\/extension-files\/roost\/[a-f0-9]{40}\.svg$/.test(logo), true);
is('the old picture is gone', await run(`fetch(${JSON.stringify(was)}, { cache: 'no-store' }).then((r) => r.status)`), 404);

await send('Page.navigate', { url: `${base}/` });
await wait(5000);
is('after a reload the page has them', await run(`[document.documentElement.getAttribute('data-roost-float'), getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(settings.logo.token)}).includes(${JSON.stringify(logo)})]`), [String(changed.menuFloat), true]);

const other = await browser();
await other.signIn(base, 'person');
await other.send('Page.navigate', { url: `${base}/` });
await wait(6000);
is('another person sees them', await other.run(`[window.SiteConfiguration.theme.settings.darkBackground, window.SiteConfiguration.theme.settings.side, window.SiteConfiguration.theme.settings.menuGap, window.SiteConfiguration.theme.settings.menuFloat, window.SiteConfiguration.theme.settings.logo]`), [changed.darkBackground, changed.side, changed.menuGap, changed.menuFloat, logo]);

// Versions: keep this one, change, open it again. Then the one kept before the update.
await studio();
await section('Designs');
await type(`document.querySelector('.roost-studio input[aria-label="Name for this design"]')`, 'After the update');
await press(button('Keep'));
await wait(2500);
const kept = await run(`fetch('/api/admin/extensions/roost/versions', { headers: { Accept: 'application/json' } }).then((r) => r.json()).then((r) => r.versions.map((v) => v.name))`);
is('both kept designs are listed', ['After the update', 'Before the update'].every((n) => kept.includes(n)), true);
const open = async (name) => {
    await press(`[...document.querySelectorAll('.roost-studio button[title="Open this design"]')].find((b) => b.innerText.startsWith(${JSON.stringify(name)}))`);
    await wait(2000);
    await save();
};
await open('Before the update');
const filled = JSON.parse(readFileSync(resolve(out, '../filled.json'), 'utf8')).values;
const now = await values();
is('the design kept before the update comes back whole', Object.keys(filled).filter((key) => now[key] !== filled[key]), []);
await open('After the update');
is('the design kept now comes back', pick(await values(), Object.keys(changed)), changed);

// A ready design.
await section('Tools');
await press(button('Back to the start'));
await wait(1500);
await save();
await section('Designs');
const before = await values();
await press(`document.querySelectorAll('.roost-studio .roost-design')[1]`);
await wait(2500);
await save();
const ready = await values();
// The card of a design is marked only while every one of its values is what the panel has.
await section('Designs');
is('a ready design is applied', [Object.keys(ready).some((key) => ready[key] !== before[key]), await run(`document.querySelectorAll('.roost-studio .roost-design')[1].getAttribute('aria-pressed')`)], [true, 'true']);

// A file out, something else, the file in.
await section('Tools');
await run(`(() => { window.__files = []; const make = URL.createObjectURL; URL.createObjectURL = (blob) => { blob.text().then((t) => window.__files.push(t)); return make(blob); }; HTMLAnchorElement.prototype.click = function () {}; return 1; })()`);
await press(button('Save as a file'));
await until(`window.__files.length > 0`, 'the file');
const saved = await run(`window.__files[0]`);
writeFileSync(`${out}/design.json`, saved);
is('the file holds every value but pictures', Object.keys(JSON.parse(saved).settings).length, Object.entries(settings).filter(([key, s]) => s.type !== 'image' && ready[key] !== null).length);
await press(button('Back to the start'));
await wait(1500);
await save();
await section('Tools');
await file(`document.querySelector('.roost-studio input[type=file][accept^="application/json"]')`, `${out}/design.json`);
await wait(2000);
await save();
const back = await values();
is('the file brings it back', Object.entries(JSON.parse(saved).settings).filter(([key, value]) => back[key] !== value).map(([key]) => key), []);

// Requests made by hand.
const ask = (who, method, url, body) => who.run(`fetch(${JSON.stringify(url)}, { method: '${method}', redirect: 'manual', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': decodeURIComponent((document.cookie.match(/XSRF-TOKEN=([^;]+)/) ?? [])[1] ?? '') }${body === undefined ? '' : `, body: ${JSON.stringify(JSON.stringify(body))}`} }).then((r) => r.status)`);
const stored = await values();
const bad = { darkBackground: 'red;}body{display:none', side: '"><script>', menuGap: 9999, menuFloat: 'yes', footer: 'x'.repeat(5000), logo: 'x.png" onerror="', worldNight: 'url(https://example.test/a)', density: ['compact'] };
for (const [key, value] of Object.entries(bad)) if (key !== 'logo') is(`refused: ${key}`, await ask(admin, 'PATCH', '/api/admin/extensions/roost/look', { settings: { [key]: value } }), 422);
is('a picture cannot be set by name', await ask(admin, 'PATCH', '/api/admin/extensions/roost/look', { settings: { logo: bad.logo } }), 422);
is('a name nobody knows is left out', await ask(admin, 'PATCH', '/api/admin/extensions/roost/look', { settings: { unknownThing: 'x' } }), 204);
is('too many at once', await ask(admin, 'PATCH', '/api/admin/extensions/roost/look', { settings: Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`k${i}`, 1])) }), 422);
is('a picture for what is no picture', await ask(admin, 'DELETE', '/api/admin/extensions/roost/look/footer/image'), 404);
is('a picture with a script', await run(`(() => { const body = new FormData(); body.append('file', new File(['<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" onload="alert(1)"><rect width="8" height="8"/></svg>'], 'a.svg', { type: 'image/svg+xml' })); return fetch('/api/admin/extensions/roost/look/logo/image', { method: 'POST', body, headers: { Accept: 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)[1]) } }).then((r) => r.status); })()`), 422);
is('nothing changed by all that', await values(), stored);
is('another person may not save', await ask(other, 'PATCH', '/api/admin/extensions/roost/look', { settings: { darkBackground: '#000000' } }), 403);
is('another person may not remove a picture', await ask(other, 'DELETE', '/api/admin/extensions/roost/look/logo/image'), 403);
const guest = await browser();
await guest.send('Page.navigate', { url: `${base}/auth/login` });
await wait(4000);
is('somebody not signed in may not save', [401, 403, 419].includes(await ask(guest, 'PATCH', '/api/admin/extensions/roost/look', { settings: { darkBackground: '#000000' } })), true);
is('still nothing changed', await values(), stored);

const errors = [...new Set(admin.errors)].filter((e) => !/Transition was aborted/.test(e));
is('no script errors', errors, []);
console.log(`${checks} checks, ${wrong} wrong`);
await guest.leave();
await other.leave();
await admin.close(wrong ? 1 : 0);
