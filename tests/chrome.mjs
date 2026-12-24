// One headless Chrome over its own protocol, without libraries. CHROME says where it is; the profile goes into TEMP_DIR.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export async function browser() {
    const profile = mkdtempSync(join(process.env.TEMP_DIR ?? tmpdir(), 'chrome-'));
    const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--lang=en', '--hide-scrollbars', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
    const file = join(profile, 'DevToolsActivePort');
    for (let i = 0; !existsSync(file) && i < 120; i++) await wait(250);
    await wait(300);
    const tab = await (await fetch(`http://127.0.0.1:${readFileSync(file, 'utf8').split('\n')[0]}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((done) => (ws.onopen = done));
    let count = 0;
    const open = new Map(), errors = [];
    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.id) return open.get(message.id)?.(message), open.delete(message.id);
        if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description?.slice(0, 160) ?? message.params.exceptionDetails.text);
    };
    // Headless Chrome now and then never answers, above all for a picture: nothing here waits for ever.
    const send = (method, params = {}, limit = 30000) => new Promise((done, fail) => {
        const id = ++count;
        const late = setTimeout(() => (open.delete(id), fail(new Error(`${method}: no answer in ${limit / 1000} s`))), limit);
        open.set(id, (message) => (clearTimeout(late), message.error ? fail(new Error(`${method}: ${message.error.message}`)) : done(message.result)));
        ws.send(JSON.stringify({ id, method, params }));
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    const run = async (expression) => {
        const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
    };
    const shot = async () => {
        for (let again = 0; ; again++) {
            try {
                return Buffer.from((await send('Page.captureScreenshot', { format: 'png' }, 12000)).data, 'base64');
            } catch (cause) {
                if (again === 3) throw cause;
                await send('Page.bringToFront').catch(() => {});
            }
        }
    };
    /** Waits until the page stands still: the same picture three times in a row. */
    const settle = async () => {
        let last, same = 0, picture;
        for (let i = 0; i < 60 && same < 2; i++) {
            await wait(500);
            await run(`document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = 0; } catch {} })`);
            picture = await shot();
            same = last && picture.equals(last) ? same + 1 : 0;
            last = picture;
        }
        return picture;
    };
    const go = async (url) => {
        await send('Page.navigate', { url: 'about:blank' });
        await send('Page.navigate', { url });
        for (let i = 0; i < 80; i++) {
            await wait(400);
            if (await run(`document.readyState === 'complete' && (document.getElementById('app')?.innerText.length ?? 0) > 10`).catch(() => false)) break;
        }
        await run(`document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode().catch(() => 0)))).then(() => 1)`);
        return settle();
    };
    /** Signs in with the test account of a test panel. */
    const signIn = async (base, user = process.env.PANEL_USER ?? 'admin') => {
        await send('Page.navigate', { url: `${base}/auth/login` });
        await wait(2500);
        const status = await run(`fetch('/sanctum/csrf-cookie').then(() => fetch('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': decodeURIComponent((document.cookie.match(/XSRF-TOKEN=([^;]+)/) ?? [])[1] ?? '') }, body: ${JSON.stringify(JSON.stringify({ user, password: process.env.PANEL_PASSWORD }))} })).then((r) => r.status)`);
        if (status !== 200) throw new Error(`Sign in as ${user}: ${status}`);
    };
    const close = async (code) => {
        try { await send('Browser.close'); } catch {}
        ws.close();
        chrome.kill();
        process.exit(code);
    };
    return { send, run, go, shot, settle, signIn, close, errors };
}
