// Checks what the eye cannot go through: thousands of mixed palettes, every world in many shapes, and which world a game gets.
// Run: node --experimental-strip-types scripts/check.mjs
import { registerHooks } from 'node:module';

registerHooks({ resolve: (name, from, next) => next(/^\.\.?\//.test(name) && !/\.\w+$/.test(name) ? `${name}.ts` : name, from) });
const { contrast, mix, textOn, under } = await import('../src/palette.ts');
const { scenes, world } = await import('../src/world/draw.ts');
const { guess } = await import('../src/world/pick.ts');
const { designs } = await import('../src/designer/designs.ts');
const bad = [];

let palettes = 0;
let worst = 99;
for (let base = 0; base < 360; base += 15)
    for (let tint = 0; tint <= 8; tint += 2)
        for (let main = 0; main < 360; main += 15)
            for (const c of Object.values(mix({ base, tint, main, frame: (main + 120) % 360 }))) {
                palettes++;
                const lowest = Math.min(...['text', 'quiet', 'mark', 'running', 'waiting', 'danger'].flatMap((ink) => under.map((on) => contrast(c[ink], c[on]))), contrast(c.primary, textOn(c.primary)));
                worst = Math.min(worst, lowest);
                if (lowest < 4.5) bad.push(`palette ${base} ${tint} ${main}: ${lowest.toFixed(2)}`);
            }

const began = performance.now();
let drawn = 0;
let largest = 0;
for (const scene of Object.keys(scenes))
    for (let seed = 0; seed < 100; seed++)
        for (const width of [340, 560, 1900]) {
            const shapes = world(scene, `id${seed}`, width);
            drawn++;
            largest = Math.max(largest, shapes.reduce((sum, { d }) => sum + d.length, 0));
            if (shapes.some(({ d }) => /NaN|undefined|Infinity/.test(d))) bad.push(`${scene} ${seed} ${width}: broken shape`);
        }
const time = performance.now() - began;

const games = {
    blocks: ['Paper', 'Forge Minecraft'], isle: ['ArkAscendedServer', 'Ark: Survival Evolved'], wastes: ['Rust', './RustDedicated'], meadow: ['Palworld', './PalServer.sh'], fjord: ['./valheim_server.x86_64'],
    outpost: ['Counter-Strike: Global Offensive', 'CS2'], city: ['FiveM', './alpine/opt/cfx-server/FXServer'], cavern: ['Terraria'], works: ['Factorio', 'Satisfactory'], deadtown: ['Project Zomboid'], tinker: ['Garrys Mod'], skyland: ['Hytale'],
    route: ['Euro Truck Simulator 2'], farm: ['Farming Simulator 25'], signal: ['Teamspeak3 Server', 'Mumble'],
};
for (const [scene, names] of Object.entries(games)) for (const name of names) if (guess([name]) !== scene) bad.push(`${name} gets ${guess([name])}, not ${scene}`);
for (const name of ['', 'x', 'My server']) if (guess([name]) !== null) bad.push(`"${name}" gets ${guess([name])}`);

const ids = new Set();
const forms = new Map();
for (const { id, scene, fits, settings: s, boards } of designs) {
    if (ids.has(id)) bad.push(`${id} is there twice`);
    ids.add(id);
    for (const one of [scene, ...fits]) if (!(one in scenes)) bad.push(`${id}: no world ${one}`);
    for (const list of Object.values(boards)) if (new Set(list.map((block) => block.id)).size !== list.length) bad.push(`${id}: two blocks of one name`);
    // No two may be the same but for the colours.
    const form = [s.menu ?? 'rail', s.side ?? 'left', s.servers ?? 'tiles', s.card ?? 'under', s.stage ?? true, s.head ?? 'plate', s.headline ?? 'same'].join();
    if (forms.has(form)) bad.push(`${id} is built like ${forms.get(form)}`);
    forms.set(form, id);
}
if (bad.length) {
    console.error(bad.slice(0, 40).join('\n'));
    process.exit(1);
}
console.log(`${palettes} palettes, lowest contrast ${worst.toFixed(2)}; ${drawn} worlds in ${Math.round(time)} ms, largest ${Math.round(largest / 1024)} KB; ${designs.length} designs, none built like another`);
