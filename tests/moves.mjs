// Moves around the panel as a person does: favourites, groups, tabs, search, ways back. node moves.mjs <url> <server> (PANEL_USER, PANEL_PASSWORD)
// It keeps everything in the storage of its own browser and changes nothing on the panel.
import { browser, wait } from './chrome.mjs';

const [base, server] = process.argv.slice(2), home = `/server/${server}`;
const page = await browser(), { send, run } = page;
await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
await page.signIn(base);
let bad = 0;
const until = async (what, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(80)) if (await run(`!!(${what})`).catch(() => false)) return true; return false; };
const say = (name, good) => { console.log(good ? 'ok  ' : 'BAD ', name); if (!good) bad++; };
const key = async (name, code = 0, modifiers = 0, text) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: name, code: name.length === 1 ? `Key${name.toUpperCase()}` : name, windowsVirtualKeyCode: code, modifiers, ...(text && type === 'keyDown' ? { text } : {}) }); };
const click = async (selector, button = 'left') => {
    const at = await run(`(() => { const one = document.querySelector(${JSON.stringify(selector)}); one?.scrollIntoView({ block: 'nearest' }); const box = one?.getBoundingClientRect(); return box && { x: box.x + box.width / 2, y: box.y + box.height / 2 }; })()`);
    if (!at) return false;
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...at, button: type === 'mouseMoved' ? 'none' : button, clickCount: 1 });
    return true;
};
const at = (path) => `location.pathname === '${path}'`;
const open = async (path) => { await page.go(base + path); await until(`document.querySelector('[data-key="server:game-pages"], [data-group]')`); await wait(700); };
const starred = `[...document.querySelectorAll('.roost-folds [role=group].contents [data-key]')].map((one) => one.dataset.key).join()`;
const ask = async (words) => { await key('k', 75, 2); const there = await until(`document.querySelector('.roost-ask input')`); await wait(250); await run(`document.activeElement?.select?.()`); await send('Input.insertText', { text: words }); await wait(700); return there; };

await open(home);
await click('[data-group=files]');
say('a group opens', await until(`!document.querySelector('#roost-fold-files').hidden`));
await click('[data-entry=databases]', 'right');
await until(`document.querySelector('[role=menu]')`); await wait(250);
await run(`[...document.querySelectorAll('[role=menuitem]')][0]?.click()`);
say('a right press makes a favourite', await until(`${starred} === 'server:databases'`, 3000));
await wait(300);
await open(home);
say('group and favourite are remembered', (await run(`!document.querySelector('#roost-fold-files').hidden`)) && (await run(starred)) === 'server:databases');
await run(`document.querySelector('.roost-folds [role=group].contents [data-key]').focus()`);
await key('F10', 121, 8);
if (!(await until(`document.querySelector('[role=menu]')`, 1500))) await key('ContextMenu', 93);
// Chromium on Linux makes no "contextmenu" out of keys pressed from outside. Then the test sends what a real key sends there.
if (!(await until(`document.querySelector('[role=menu]')`, 1500))) await run(`(() => { const one = document.activeElement, box = one.getBoundingClientRect(); one.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 0, clientX: box.x + 9, clientY: box.y + 9 })); })()`);
say('the keyboard opens the menu of an entry', await until(`document.querySelector('[role=menu]')`, 2000));
await wait(250);
await run(`[...document.querySelectorAll('[role=menuitem]')][0]?.click()`);
say('and takes the favourite away', await until(`${starred} === ''`, 3000));
await wait(300);

await click('[data-key="server:game-pages"]');
say('the entry of the game opens a page with tabs', await until(`document.querySelector('.roost-tab[data-status=active]')`));
const first = await run('location.pathname');
const other = await run(`new URL([...document.querySelectorAll('.roost-tab')].find((one) => one.dataset.status !== 'active').href).pathname`);
await click(`.roost-tab[href$="${other}"]`);
say('a tab opens', await until(at(other)));
say('and the entry of the game stays lit', await until(`document.querySelector('[data-key="server:game-pages"]').matches('[data-status=active], [data-inside]')`));
await run('history.back()');
say('the back button goes one tab back', await until(at(first)));

say('Ctrl K opens the search', await ask('wrlds'));
say('worlds is found with a letter missing', /world/i.test(await run(`document.querySelector('.roost-found [aria-selected=true]')?.textContent ?? ''`)));
await key('Enter', 13, 0, '\r');
say('Enter opens it', await until(at(`${home}/worlds`)));
await wait(500);
for (const [words, name] of [['backups', /backup/i], ['rust island', /rust island/i], ['nodes', /nodes/i], ['zzqqzz', /^$/]]) {
    await ask(words);
    await until(`!document.querySelector('.roost-found [aria-busy=true]')`, 1500); await wait(900);
    // The servers come from the panel, which can take a while on a busy machine.
    if (name.source !== '^$') await until(`${name}.test(document.querySelector('.roost-found [aria-selected=true]')?.textContent ?? '')`, 6000);
    const got = await run(`document.querySelector('.roost-found [aria-selected=true]')?.textContent ?? ''`);
    say(`search "${words}": ${got || 'nothing'}`, name.test(got));
    await key('Escape', 27); await until(`!document.querySelector('.roost-ask')`, 2000); await wait(250);
}
say('Escape closes the search and leaves the page', await run(at(`${home}/worlds`)));

await page.go(`${base}/panel/extensions/plans`); await wait(2500);
const back = await run(`document.querySelector('.roost-back-to')?.textContent ?? ''`);
say(`a page below another says "${back}"`, !!back);
const from = await run('location.pathname');
await run(`(() => { const one = document.querySelector('main input[type=text], main input:not([type])'); one?.focus(); })()`);
if (await run(`document.activeElement?.tagName === 'INPUT'`)) { await key('Escape', 27); await wait(500); say('Escape in a field stays', await run(at(from))); }
await run('document.activeElement?.blur()');
await key('Escape', 27);
say('Escape goes back', await until(`location.pathname !== '${from}'`, 3000));
const wrong = [...new Set(page.errors)].filter((one) => !/localStorage/.test(one));
say(`no page errors ${wrong.slice(0, 3).join(' | ')}`, !wrong.length);
await page.close(bad ? 1 : 0);
