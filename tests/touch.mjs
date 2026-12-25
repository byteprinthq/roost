// A finger instead of a mouse: a long press on an entry of the phone's menu makes a favourite, a short one opens the page.
// node touch.mjs <url> <server> (PANEL_USER, PANEL_PASSWORD). Changes nothing on the panel.
import { browser, wait } from './chrome.mjs';
const [base, server] = process.argv.slice(2);
const page = await browser(), { send, run } = page;
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await page.signIn(base);
let bad = 0;
const say = (name, good) => { console.log(good ? 'ok  ' : 'BAD ', name); if (!good) bad++; };
const until = async (what, ms = 10000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await run(`!!(${what})`).catch(() => false)) return true; return false; };
const touch = async (selector, ms) => {
    const at = await run(`(() => { const one = document.querySelector(${JSON.stringify(selector)}); one?.scrollIntoView({ block: 'center' }); const box = one?.getBoundingClientRect(); return box && { x: box.x + box.width / 2, y: box.y + box.height / 2 }; })()`);
    if (!at) return false;
    await wait(200);
    // The finger does not wait for the page: an answer to its coming would make a short touch on a slow phone a long one.
    const came = send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await wait(ms);
    await Promise.all([came, send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })]);
    return true;
};
const home = `/server/${server}`, starred = `[...document.querySelectorAll('.roost-folds [role=group].contents [data-key]')].map((one) => one.dataset.key).join()`;
const menu = async () => { await touch('[aria-controls=roost-menu]', 60); return until(`document.querySelector('[data-group]')?.checkVisibility()`); };
await page.go(base + home);
say('a touch opens the menu', await menu());
await wait(500);
await touch('[data-group=files]', 60);
say('a touch opens a group', await until(`!document.querySelector('#roost-fold-files').hidden`));
await wait(300);
// On a slow phone the page hears of the finger long after it is gone. The menu stays, and nothing else happens.
const entry = '[data-entry=databases]', opened = `!!document.querySelector('[role=menu]')`;
const slow = (rate) => send('Emulation.setCPUThrottlingRate', { rate });
for (const rate of [20, 6, 1]) for (const ms of [6000, 2000, 600]) {
    await slow(rate);
    await touch(entry, ms);
    await until(opened, 15000);
    await wait(rate === 1 ? 1000 : 4000);
    await slow(1);
    await wait(700);
    say(`slower ${rate}, ${ms} ms: a long press opens the menu of an entry, it stays, and the page does not change`, (await run(opened)) && (await run('location.pathname')) === home);
    if (rate === 1 && ms === 600) break;
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    if (!(await until(`!document.querySelector('[role=menu]') && document.querySelector('${entry}')?.checkVisibility()`, 5000))) { await page.go(base + home); await menu(); }
    await wait(300);
}
await wait(300);
await touch('[role=menuitem]', 60);
say('a touch makes the favourite', await until(`${starred} === 'server:databases'`, 3000));
await wait(500);
for (const rate of [1, 6]) {
    const from = await run(`(() => { const box = document.querySelector('${entry}').getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; })()`);
    await slow(rate);
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let n = 1; n <= 12; n++) await wait(25), await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x, y: from.y - n * 10 }] });
    await wait(800);
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(rate * 500);
    await slow(1);
    say(`slower ${rate}: scrolling opens neither the menu nor a page`, !(await run(opened)) && (await run('location.pathname')) === home);
}
await slow(6);
await touch('.roost-folds [role=group].contents [data-key]', 60);
say('a short touch on it opens the page', await until(`location.pathname === '${home}/databases'`, 20000));
await slow(1);
await page.go(`${base}${home}/databases`);
await until(`document.querySelector('[aria-controls=roost-menu]')`);
await menu();
say('it is remembered', (await run(starred)) === 'server:databases');
await page.close(bad ? 1 : 0);
