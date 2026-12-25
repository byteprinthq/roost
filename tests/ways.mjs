// Pictures of the menu, the search and the way back, and what fits on a laptop. node ways.mjs <url> <server> <out folder> <name=path@WxH@scheme@menu[@script]>...
// menu: wide, rail or own (what the owner chose). PANEL_USER says who, and with that in which language.
import { mkdirSync, writeFileSync } from 'node:fs';
import { browser, wait } from './chrome.mjs';

const [base, server, out, ...shots] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const page = await browser();
const { send, run } = page;
await page.signIn(base);
for (const one of shots) {
    const [, name, path, size, scheme = 'dark', menu = 'wide', ...script] = /^([^=]+)=([^@]*)@([^@]+)(?:@([^@]+))?(?:@([^@]+))?(?:@([^]+))?$/.exec(one);
    const [width, height] = size.split('x').map(Number);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await send('Network.setCookie', { name: 'pterodactyl_scheme', value: scheme, url: base });
    await run(menu === 'own' ? `localStorage.removeItem('roost:menu-as')` : `localStorage.setItem('roost:menu-as', '${menu}')`);
    await page.go(base + path.replace('$', server));
    const said = script[0] ? await run(script[0]) : null;
    if (script[0]) await wait(700);
    writeFileSync(`${out}/${name}.png`, await page.shot());
    const fits = await run(`(() => { const box = document.querySelector('#roost-menu .roost-scroll') ?? document.querySelector('#roost-menu'); return box ? [box.scrollHeight, box.clientHeight, document.querySelectorAll('#roost-menu .roost-item').length, document.documentElement.scrollWidth - innerWidth] : null; })()`);
    console.log(name, 'menu needs/has', fits?.slice(0, 2).join('/'), 'entries', fits?.[2], 'too wide', fits?.[3], said ?? '');
}
if (page.errors.length) console.log('errors:', [...new Set(page.errors)].slice(0, 5).join(' | '));
await page.close(0);
