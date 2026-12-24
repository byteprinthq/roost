// Compares two folders of browser.mjs: every token, attribute and value, and the picture data. node compare.mjs <before> <after>
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { resolve } from 'node:path';
import { browser } from './chrome.mjs';

const [a, b] = process.argv.slice(2).map((dir) => resolve(dir));
const [before, after] = [a, b].map((dir) => JSON.parse(readFileSync(`${dir}/state.json`, 'utf8')));
let wrong = 0, states = 0, pictures = 0, same = 0;
const page = await browser();
for (const [key, old] of Object.entries(before)) {
    const now = after[key];
    states++;
    if (!isDeepStrictEqual(old, now)) {
        wrong++;
        console.log('DIFFERS', key, Array.isArray(old) ? `${old} / ${now}` : ['tokens', 'attributes', 'settings'].flatMap((part) => Object.keys(old[part]).filter((k) => !isDeepStrictEqual(old[part][k], now?.[part]?.[k])).slice(0, 4).map((k) => `${part}.${k}: ${JSON.stringify(old[part][k])} -> ${JSON.stringify(now?.[part]?.[k])}`)).join('; ') || ['html', 'style', 'lang', 'dir'].filter((k) => !isDeepStrictEqual(old[k], now?.[k])).join());
    }
    if (key.endsWith('noscript')) continue;
    pictures++;
    const [one, two] = [a, b].map((dir) => readFileSync(`${dir}/${key}.png`));
    // The pictures' pixels, not their files.
    const off = one.equals(two) ? 0 : await page.run(`(async () => { const [x, y] = await Promise.all(${JSON.stringify([one, two].map((p) => p.toString('base64')))}.map(async (data) => { const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob()); const c = new OffscreenCanvas(image.width, image.height).getContext('2d'); c.drawImage(image, 0, 0); return c.getImageData(0, 0, image.width, image.height); }));
        if (x.width !== y.width || x.height !== y.height) return -1; let n = 0; for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++; return n; })()`);
    if (off === 0) same++;
    else console.log('PICTURE', key, off, 'pixels differ');
}
const first = Object.values(before).find((one) => one.tokens);
console.log(`${states} states compared (${Object.keys(first.tokens).length} tokens, ${Object.keys(first.attributes).length} attributes, ${Object.keys(first.settings).length} values each), ${wrong} differ; ${same}/${pictures} pictures the same pixel for pixel`);
await page.close(wrong || same !== pictures ? 1 : 0);
