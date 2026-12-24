// What a test panel shows with Roost, for every page, scheme, language and width: each token and attribute the settings
// write, every value the page's script gets, and a picture. node browser.mjs <url> <panel container> <out folder> <settings.json>
// The sign-in is the test panel's: PANEL_USER (admin) and PANEL_PASSWORD from the environment.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { browser, wait } from './chrome.mjs';

const [base, panel, out, list] = process.argv.slice(2);
const settings = JSON.parse(readFileSync(list, 'utf8'));
const tokens = Object.values(settings).map((one) => one.token).filter(Boolean);
const attributes = Object.values(settings).map((one) => one.attribute).filter(Boolean);
mkdirSync(out, { recursive: true });
const docker = (...args) => execFileSync('docker', ['exec', panel, ...args], { env: { ...process.env, MSYS_NO_PATHCONV: '1' }, encoding: 'utf8' });
const language = (lang) => {
    // Somebody signed in has a language of their own; the sign-in page has the panel's.
    docker('php', 'artisan', 'tinker', `--execute=Pterodactyl\\Models\\User::query()->where('username','admin')->update(['language'=>'${lang}']);`);
    docker('sh', '-c', `sed -i '/^APP_LOCALE=/d' /app/var/.env; echo APP_LOCALE=${lang} >> /app/var/.env`);
};

const page = await browser();
const { send, run, go } = page;
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const state = () => run(`(() => { const root = document.documentElement, css = getComputedStyle(root);
    return { tokens: Object.fromEntries(${JSON.stringify(tokens)}.map((t) => [t, css.getPropertyValue(t).trim()])),
        attributes: Object.fromEntries(${JSON.stringify(attributes)}.map((a) => [a, root.getAttribute(a)])),
        html: [...root.attributes].map((a) => a.name + '=' + a.value).filter((a) => !a.startsWith('style=')).sort(),
        style: document.getElementById('theme-settings').textContent,
        settings: window.SiteConfiguration.theme.settings, lang: root.lang, dir: root.dir || getComputedStyle(document.body).direction }; })()`);

const results = {};
async function capture(name, url, lang) {
    for (const scheme of ['dark', 'light'])
        for (const width of [1440, 390]) {
            await send('Emulation.setDeviceMetricsOverride', { width, height: width < 500 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 500 });
            await send('Network.setCookie', { name: 'pterodactyl_scheme', value: scheme, url: base });
            const key = `${name}-${scheme}-${lang}-${width}`;
            // The panel lets one person open only so many consoles a minute; past that its notice is in the picture.
            if (name === 'server') await wait(Number(process.env.PACE ?? 15000));
            const picture = await go(base + url);
            writeFileSync(`${out}/${key}.png`, picture);
            results[key] = await state();
            // Before any script has run, the page already has the saved colours.
            if (name === 'signin' && width === 1440) {
                await send('Emulation.setScriptExecutionDisabled', { value: true });
                await send('Page.navigate', { url: base + url });
                await wait(2500);
                const bare = await run(`[getComputedStyle(document.body).backgroundColor, document.getElementById('theme-settings').textContent.length, document.documentElement.className]`);
                results[`${key}-noscript`] = bare;
                await send('Emulation.setScriptExecutionDisabled', { value: false });
            }
        }
}

for (const lang of ['en', 'ar']) {
    language(lang);
    await send('Network.clearBrowserCookies');
    await capture('signin', '/auth/login', lang);
    await page.signIn(base);
    const server = await run(`fetch('/api/client', { headers: { Accept: 'application/json' } }).then((r) => r.json()).then((r) => r.data[0].attributes.identifier)`);
    await capture('dashboard', '/', lang);
    await capture('server', `/server/${server}`, lang);
}
language('en');
writeFileSync(`${out}/state.json`, JSON.stringify(results, null, 1));
console.log(Object.keys(results).length, 'states in', out, page.errors.length ? `errors: ${[...new Set(page.errors)].slice(0, 6).join(' | ')}` : 'no page errors');
await page.close(0);
