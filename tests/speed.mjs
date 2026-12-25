// How long the panel takes with this theme, in a real browser: the first page cold and warm, ten presses in the menu of a server,
// and what the page does while nobody touches it. node speed.mjs <url> <server> [runs]
// The sign-in is the test panel's: PANEL_USER (admin) and PANEL_PASSWORD from the environment.
import { browser, wait } from './chrome.mjs';

const [base, server, runs = '3'] = process.argv.slice(2);
const pages = ['files', 'backups', 'network', 'startup', 'players', 'logs', 'worlds', 'support', 'zrzurbot', 'settings'];
const page = await browser();
const { send, run, on } = page;
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const kb = (bytes) => `${Math.round(bytes / 1024)} kB`;
await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
    window.__link = (path) => [...document.querySelectorAll('.roost-tab, #roost-menu a:not([data-last])')].find((one) => new URL(one.href).pathname === path && one.dataset.key !== 'server:game-pages');
    // Shows the link: true, or 'game' when it can only be a tab that is not on this page.
    window.__open = (path) => {
        const link = __link(path);
        if (!link) return document.querySelector('[data-key="server:game-pages"]') && !document.querySelector('.roost-tabs') ? 'game' : null;
        const fold = link.closest('.roost-folded');
        if (fold?.hidden) document.querySelector('[aria-controls="' + fold.id + '"]').click();
        requestAnimationFrame(() => link.scrollIntoView({ block: 'center', inline: 'center' }));
        return true;
    };
    localStorage.setItem('roost:menu-as', 'wide');
    window.__shift = 0;
    new PerformanceObserver((list) => { for (const one of list.getEntries()) if (!one.hadRecentInput) window.__shift += one.value; }).observe({ type: 'layout-shift', buffered: true });
    // The page is there when its part of the panel has words and nothing turns in it, and stays so for a quarter of a second.
    // What stood there before the press does not count.
    window.__there = (path) => new Promise((done) => {
        const old = [...document.querySelectorAll('main :is(h1, h2, h3, p, input, table, li, label)')].filter((one) => !one.closest('.roost-head'));
        const start = performance.now();
        let since = 0;
        const look = () => {
            const now = performance.now(), main = document.querySelector('.roost-inside') ?? document.querySelector('main');
            const good = main && location.pathname.replace(/\\/+$/, '') === path && main.innerText.trim().length > 12 && !old.some((one) => one.isConnected && one.checkVisibility()) && !main.querySelector('.animate-spin, [aria-busy=true], [data-slot=skeleton], .animate-pulse');
            if (!good) since = 0;
            else if (!since) since = now;
            if ((since && now - since > 250) || now - start > 12000) return done(Math.round((since || now) - start));
            requestAnimationFrame(look);
        };
        look();
    });`,
});
await page.signIn(base);

let loads = new Map();
on('Network.responseReceived', ({ requestId, response }) => loads.set(requestId, { url: response.url, bytes: 0, cached: response.fromDiskCache, from: response.timing?.requestTime ?? 0, api: /\/api\//.test(response.url) }));
on('Network.loadingFinished', ({ requestId, encodedDataLength, timestamp }) => loads.has(requestId) && Object.assign(loads.get(requestId), { bytes: encodedDataLength, till: timestamp }));
/** How long at least one question to the panel was under way, in ms: the server and the way there. The rest is the browser. */
const waited = () => {
    let sum = 0, end = 0;
    for (const { from, till } of [...loads.values()].filter((one) => one.api && one.from && one.till).sort((a, b) => a.from - b.from)) if (till > end) (sum += till - Math.max(from, end)), (end = till);
    return Math.round(sum * 1000);
};

const home = `/server/${server}`;
for (const kind of ['cold', 'warm']) {
    const times = [], shifts = [], answers = [];
    for (let i = 0; i < Number(runs); i++) {
        await send('Page.navigate', { url: 'about:blank' });
        if (kind === 'cold') await send('Network.clearBrowserCache');
        loads = new Map();
        await send('Page.navigate', { url: `${base}${home}/startup` });
        for (let tries = 0; tries < 50 && !(await run(`typeof __there === 'function'`).catch(() => false)); tries++) await wait(20);
        await run(`__there('${home}/startup')`);
        times.push(await run(`Math.round(performance.now() - 250)`));
        answers.push(await run(`Math.round(performance.getEntriesByType('navigation')[0].responseStart)`));
        await wait(1500);
        shifts.push(await run(`Math.round(__shift * 1000) / 1000`));
    }
    const all = [...loads.values()].filter(({ url }) => url.startsWith(base)), own = all.filter(({ url }) => /\/roost[/@-]/.test(url) || url.includes('ext-roost'));
    const sum = (list) => list.reduce((bytes, one) => bytes + one.bytes, 0);
    console.log(`${kind}: content after ${middle(times)} ms (${times.join(', ')}), first answer of the panel ${middle(answers)} ms; ${all.length} files, ${kb(sum(all))}; of these Roost ${own.length} files, ${kb(sum(own))}; moved ${middle(shifts)}`);
    if (process.env.FILES && kind === 'cold') for (const one of own) console.log('   ', kb(one.bytes), one.url.replace(base, ''));
}

const rows = [];
for (const round of ['first', 'again']) {
    for (const name of pages) {
        const sees = await run(`__open('${home}/${name}')`);
        if (sees === 'game') {
            // A tab of the game: its entry first, as somebody would who comes from elsewhere. Only the press on the tab counts.
            await run(`document.querySelector('[data-key="server:game-pages"]').click()`);
            await wait(2500);
            await run(`__open('${home}/${name}')`);
        } else if (!sees) {
            console.log(`no entry for ${name}`);
            continue;
        }
        if (await run(`location.pathname === '${home}/${name}'`)) {
            // The entry of the game opens this very page. From the page beside it, then.
            await run(`[...document.querySelectorAll('.roost-tab')].find((one) => one.dataset.status !== 'active')?.click()`);
            await wait(2500);
        }
        await wait(350);
        loads = new Map();
        const { x, y } = await run(`(() => { const box = __link('${home}/${name}').getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; })()`);
        // As a hand does it: over the entry, a moment, down, up.
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        await wait(150);
        await run(`addEventListener('click', () => (window.__took = __there('${home}/${name}')), { once: true, capture: true })`);
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
        await wait(60);
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
        const took = await run(`window.__took`);
        rows.push({ round, name, took, files: loads.size, api: Math.min(waited(), took) });
        if (process.env.FILES) console.log(name, round, [...loads.values()].map((one) => one.url.replace(base, '').slice(-70)).join(' '));
        await wait(300);
    }
}
for (const name of pages) {
    const [first, again] = ['first', 'again'].map((round) => rows.find((row) => row.name === name && row.round === round));
    if (first) console.log(`${name.padEnd(10)} press to content ${String(first.took).padStart(5)} ms, ${first.files} requests, waiting for the panel ${first.api} ms; again ${String(again.took).padStart(5)} ms`);
}
for (const round of ['first', 'again']) console.log(`${round}: middle of ${pages.length} pages ${middle(rows.filter((row) => row.round === round).map((row) => row.took))} ms`);

// Nothing changes: how much the page still does.
await wait(2000);
loads = new Map();
const metric = async () => Object.fromEntries((await send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));
await send('Performance.enable');
await run(`window.__changes = {}; window.__watch = new MutationObserver((list) => { for (const { target } of list) { const at = target.nodeType === 1 ? target : target.parentElement; const name = at?.closest('#roost-menu') ? 'menu' : at?.closest('.roost-head') ? 'head' : at?.closest('main') ? 'page' : 'else'; __changes[name] = (__changes[name] ?? 0) + 1; } }); __watch.observe(document, { subtree: true, childList: true, attributes: true, characterData: true })`);
const before = await metric();
await wait(8000);
const after = await metric();
console.log(`idle for 8 s: script ${Math.round((after.ScriptDuration - before.ScriptDuration) * 1000)} ms, layout ${Math.round((after.LayoutDuration + after.RecalcStyleDuration - before.LayoutDuration - before.RecalcStyleDuration) * 1000)} ms, all work ${Math.round((after.TaskDuration - before.TaskDuration) * 1000)} ms, changes ${JSON.stringify(await run('__changes'))}, ${loads.size} requests`);
console.log(page.errors.length ? `errors: ${[...new Set(page.errors)].slice(0, 5).join(' | ')}` : 'no page errors');
await page.close(0);
