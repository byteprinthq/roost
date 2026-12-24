/**
 * Draws a world from a number: the same number always gives the same world. Flat shapes only; depth comes from
 * layers that move from the colour of the sky to the colour of the ground.
 */
import { H, between, clouds, disc, hash, hill, land, mast, n, peaks, pine, poly, random, rect, stairs, stars, sun, type Random, type Shape } from './pen';
import { lands } from './lands';
import { w } from '../key';

export { H, hash, type Ink, type Move, type Shape } from './pen';
export const scenes = {
    blocks: w('Blocks'),
    fjord: w('Fjord'),
    wastes: w('Wastes'),
    city: w('City'),
    jungle: w('Jungle'),
    orbit: w('Orbit'),
    cavern: w('Cavern'),
    works: w('Works'),
    signal: w('Signal'),
    circuit: w('Race track'),
    isle: w('Islands'),
    meadow: w('Meadow'),
    skyland: w('Sky islands'),
    keep: w('Castle'),
    farm: w('Farm'),
    route: w('Long road'),
    outpost: w('Outpost'),
    deadtown: w('Dead town'),
    haunt: w('Haunted hill'),
    avenue: w('Night avenue'),
    reef: w('Reef'),
    tinker: w('Test field'),
    harbour: w('Harbour'),
} as const;
export type Scene = keyof typeof scenes;

const draw: Record<Scene, (r: Random, w: number) => Shape[]> = {
    blocks(r, w) {
        const out: Shape[] = [...sun(r, w, true), { d: clouds(r, w, w / 130, 10), ink: 14, move: 'drift' }];
        const tree = (x: number, y: number, s: number, big: boolean) => ({
            trunk: rect(x + s, y - s * 3, s, s * 3),
            leaf: rect(x - s, y - s * 5, s * 5, s * 2) + rect(x, y - s * 6, s * 3, s) + (big ? rect(x - s, y - s * 7, s * 4, s) + rect(x, y - s * 8, s * 2, s) : ''),
        });
        const home = w * between(r, 0.2, 0.42);
        out.push({ d: stairs(w, land(r, 196, 62), 10), ink: 24 }, { d: stairs(w, land(r, 232, 52), 12), ink: 42 });
        for (const [base, high, size, ink] of [[262, 34, 14, 62], [304, 30, 18, 84]] as const) {
            const at = land(r, base, high);
            const top = (x: number) => Math.round(at(x) / size) * size;
            let leaves = '';
            let trunks = '';
            for (let x = Math.floor(between(r, 1, 5)) * size; x < w; x += Math.floor(between(r, 6, 13)) * size) {
                // Nothing grows in front of the house.
                if (x > home - 60 && x < home + 90) continue;
                const one = tree(x, top(x + size), size / 2, r() > 0.5);
                leaves += one.leaf;
                trunks += one.trunk;
            }
            let grass = '';
            for (let x = 0; x < w; x += size) grass += rect(x, top(x), size, size / 2) + (r() > 0.6 ? rect(x, top(x) + size / 2, size / 2, size / 4) : '');
            out.push({ d: trunks, ink: ink + 8 }, { d: leaves, ink: 'life', see: ink / 100 }, { d: stairs(w, at, size), ink }, { d: grass, ink: 'life', see: ink / 130 });
            if (ink === 62) {
                // A small house with light in it.
                const x = Math.round(home / size) * size;
                const y = Math.min(top(x), top(x + size), top(x + size * 2), top(x + size * 3), top(x + size * 4));
                out.push(
                    { d: rect(x, y - size * 3, size * 5, size * 6), ink: 80 },
                    { d: rect(x - size, y - size * 4, size * 7, size) + rect(x, y - size * 5, size * 5, size) + rect(x + size, y - size * 6, size * 3, size), ink: 96 },
                    { d: rect(x + size, y - size * 2.2, size, size) + rect(x + size * 3, y - size * 2.2, size, size), ink: 'lamp' }
                );
            }
        }
        return out;
    },
    fjord(r, w) {
        const out: Shape[] = [{ d: stars(r, w, w / 14, 120), ink: 'sun', see: 0.5 }, ...sun(r, w)];
        for (const [base, high, wide, ink] of [[250, 170, 190, 20], [262, 130, 150, 36]] as const) {
            const { rock, snow } = peaks(r, w, base, high, wide);
            out.push({ d: rock, ink }, { d: snow, ink: 'sun', see: ink === 20 ? 0.5 : 0.72 });
        }
        const forest = (at: (x: number) => number, low: number, high: number, clear: readonly [number, number] = [0, 0]) => {
            let d = hill(w, at);
            for (let x = 0; x < w; x += between(r, low * 0.25, low * 0.7)) if (x <= clear[0] || x >= clear[1]) d += pine(x, at(x) + 4, between(r, low, high));
            return d;
        };
        out.push({ d: forest(land(r, 246, 12), 22, 40), ink: 52 }, { d: rect(0, 262, w, 100), ink: 30 });
        out.push({ d: Array.from({ length: Math.round(w / 34) }, () => rect(r() * w, between(r, 268, 312), between(r, 18, 70), 2)).join(''), ink: 'sun', see: 0.35 });
        const shore = land(r, 312, 16);
        const x = w * between(r, 0.24, 0.44);
        const y = shore(x + 40) + 4;
        out.push(
            { d: poly([x - 8, y - 20], [x + 14, y - 52], [x + 76, y - 52], [x + 98, y - 20]), ink: 88 },
            { d: rect(x, y - 21, 90, 30), ink: 74 },
            { d: [12, 34, 66].map((at) => rect(x + at, y - 14, 9, 9)).join(''), ink: 'lamp' },
            { d: forest((at) => shore(at) + (at > x - 30 && at < x + 124 ? 26 : 0), 40, 86, [x - 20, x + 116]), ink: 92 }
        );
        return out;
    },
    wastes(r, w) {
        const out: Shape[] = [...sun(r, w), { d: clouds(r, w, w / 170), ink: 12, move: 'drift' }];
        // Flat rocks, far away.
        let mesas = '';
        for (let x = between(r, -40, 60); x < w; x += between(r, 150, 260)) {
            const [wide, y] = [between(r, 70, 150), between(r, 128, 176)];
            mesas += poly([x - 26, 260], [x - 8, y + 34], [x, y + 8], [x + 6, y], [x + wide * 0.6, y], [x + wide * 0.64, y + 12], [x + wide, y + 14], [x + wide + 9, y + 44], [x + wide + 34, 260]);
        }
        out.push({ d: mesas, ink: 22 }, { d: hill(w, land(r, 236, 22, 0.35)), ink: 36 });
        const far = land(r, 258, 20, 0.35);
        const places = Array.from({ length: Math.ceil(w / 170) + 1 }, (_, i) => i * 170 + between(r, 10, 60));
        let wires = '';
        places.forEach((x, i) => {
            const next = places[i + 1];
            if (next) wires += `M${n(x)} ${n(far(x) - 92)}Q${n((x + next) / 2)} ${n(Math.max(far(x), far(next)) - 58)} ${n(next)} ${n(far(next) - 92)}`;
        });
        out.push({ d: places.map((x) => mast(x, far(x) + 4, 98, 13)).join(''), ink: 64, line: 2 }, { d: wires, ink: 64, line: 1.2 }, { d: hill(w, far), ink: 52 });
        const near = land(r, 304, 22, 0.35);
        const x = w * between(r, 0.2, 0.42);
        const y = near(x + 45) + 8;
        out.push(
            // A shelter of metal sheets, a water tank beside it.
            { d: poly([x, y], [x, y - 40], [x + 60, y - 52], [x + 60, y]) + rect(x + 66, y - 26, 30, 26), ink: 76 },
            { d: poly([x - 8, y - 38], [x - 6, y - 45], [x + 68, y - 60], [x + 68, y - 52]) + `M${n(x + 70)} ${n(y - 26)}l5 -32h12l5 32z` + rect(x + 68, y - 82, 26, 28), ink: 90 },
            { d: rect(x + 12, y - 28, 12, 10) + rect(x + 34, y - 32, 12, 10), ink: 'lamp' },
            { d: hill(w, near), ink: 86 }
        );
        let plants = '';
        for (let px = 10; px < w; px += between(r, 30, 90)) {
            const s = between(r, 6, 16);
            const py = near(px) + 3;
            for (const lean of [-0.7, -0.35, 0, 0.35, 0.7]) plants += poly([px - 1.5, py], [px + lean * s * 1.4, py - s * (1.2 - Math.abs(lean) * 0.6)], [px + 1.5, py]);
        }
        out.push({ d: plants, ink: 'life', see: 0.8 });
        return out;
    },
    city(r, w) {
        const out: Shape[] = [{ d: stars(r, w, w / 18, 110), ink: 'sun', see: 0.45 }, ...sun(r, w)];
        for (const [low, high, wide, ink, lit] of [[150, 240, 34, 20, 0.1], [178, 262, 44, 42, 0.26], [226, 304, 62, 72, 0.4]] as const) {
            let walls = rect(0, high, w, H);
            let lamps = '';
            for (let x = -10; x < w; ) {
                const [b, y] = [between(r, wide * 0.7, wide * 1.4), between(r, low, high - 14)];
                walls += rect(x, y, b, H - y);
                const kind = r();
                if (kind > 0.72) walls += rect(x + b * 0.2, y - 9, b * 0.6, 10) + rect(x + b * 0.46, y - 34, 2.4, 26);
                else if (kind > 0.5) walls += poly([x, y], [x + b, y], [x + b, y - b * 0.42]);
                else if (kind > 0.3) walls += rect(x + b * 0.12, y - 7, b * 0.3, 8);
                const s = ink / 13;
                if (ink > 20) for (let wy = y + s * 2; wy < H; wy += s * 2.6) for (let wx = x + s * 1.4; wx < x + b - s * 1.6; wx += s * 2.2) if (r() < lit) lamps += rect(wx, wy, s, s * 1.2);
                x += b + (r() > 0.7 ? between(r, 3, 12) : 0);
            }
            out.push({ d: walls, ink }, { d: lamps, ink: 'lamp', see: ink > 60 ? 0.95 : 0.55 });
        }
        // An elevated road in front, with its lamps.
        let legs = '';
        for (let x = between(r, 10, 60); x < w; x += 118) legs += poly([x, 326], [x + 20, 326], [x + 15, H], [x + 5, H]);
        out.push({ d: rect(0, 312, w, 14) + legs, ink: 96 }, { d: Array.from({ length: Math.ceil(w / 40) }, (_, i) => rect(i * 40 + 10, 316, 14, 3)).join(''), ink: 'life', see: 0.9 });
        return out;
    },
    jungle(r, w) {
        const out: Shape[] = [...sun(r, w)];
        const v = w * between(r, 0.3, 0.46);
        out.push(
            { d: disc(v + 6, 74, 17) + disc(v + 26, 58, 22) + disc(v + 54, 48, 18) + disc(v + 78, 38, 12), ink: 18, move: 'drift' },
            { d: poly([v - 190, 280], [v - 96, 196], [v - 44, 122], [v - 20, 96], [v - 6, 102], [v + 10, 97], [v + 24, 100], [v + 56, 138], [v + 110, 204], [v + 210, 280]), ink: 28 },
            { d: poly([v - 20, 96], [v - 6, 102], [v + 10, 97], [v + 24, 100], [v + 16, 118], [v + 11, 146], [v + 4, 122], [v - 2, 170], [v - 8, 120], [v - 15, 132]), ink: 'lamp', see: 0.9 }
        );
        const canopy = (base: number, high: number, s: number) => {
            const at = land(r, base, high);
            let d = hill(w, at);
            for (let x = -10; x < w + 20; x += between(r, s * 0.5, s)) d += disc(x, at(x), between(r, s * 0.4, s * 0.8), between(r, s * 0.3, s * 0.55));
            return { d, at };
        };
        out.push({ d: canopy(226, 18, 34).d, ink: 42 });
        const mid = canopy(262, 14, 42);
        // Steps of an old temple between the trees.
        const t = w * between(r, 0.62, 0.74);
        out.push(
            { d: [0, 1, 2, 3, 4].map((i) => rect(t - 66 + i * 12, 246 - i * 16, 132 - i * 24, 60)).join('') + rect(t - 14, 164, 28, 20), ink: 58 },
            { d: rect(t - 5, 170, 10, 13), ink: 'lamp' },
            { d: mid.d, ink: 64 }
        );
        const palm = (x: number, y: number, s: number) => {
            const lean = between(r, -0.25, 0.25) * s;
            let d = `M${n(x - s * 0.04)} ${n(y)}Q${n(x)} ${n(y - s * 0.5)} ${n(x + lean)} ${n(y - s)}h${n(s * 0.05)}Q${n(x + s * 0.09)} ${n(y - s * 0.5)} ${n(x + s * 0.07)} ${n(y)}z`;
            for (const [a, b] of [[-0.62, 0.02], [-0.5, -0.24], [-0.16, -0.36], [0.22, -0.34], [0.54, -0.2], [0.62, 0.06], [-0.4, 0.26], [0.42, 0.28]]) {
                const [ex, ey] = [x + lean + a * s, y - s + b * s * 0.9];
                d += `M${n(x + lean)} ${n(y - s)}Q${n(x + lean + a * s * 0.5)} ${n(y - s + b * s * 0.5 - s * 0.24)} ${n(ex)} ${n(ey)}Q${n(x + lean + a * s * 0.5)} ${n(y - s + b * s * 0.5 - s * 0.08)} ${n(x + lean)} ${n(y - s)}z`;
            }
            return d;
        };
        const near = land(r, 318, 12);
        let palms = hill(w, near);
        for (let x = between(r, 0, 50); x < w; x += between(r, 90, 190)) palms += palm(x, near(x) + 6, between(r, 96, 160));
        let ferns = '';
        for (let x = 0; x < w; x += between(r, 16, 40)) {
            const s = between(r, 16, 34);
            for (const lean of [-1, -0.55, -0.15, 0.3, 0.7, 1.1]) ferns += `M${n(x)} ${H}Q${n(x + lean * s * 0.4)} ${n(H - s * 1.5)} ${n(x + lean * s)} ${n(H - s * (1.4 - Math.abs(lean) * 0.6))}Q${n(x + lean * s * 0.6)} ${n(H - s * 0.7)} ${n(x + 3)} ${H}z`;
        }
        out.push({ d: palms, ink: 88 }, { d: ferns, ink: 'life', see: 0.75 });
        return out;
    },
    orbit(r, w) {
        const [x, y, s] = [w * between(r, 0.6, 0.76), between(r, 118, 146), between(r, 74, 96)];
        const out: Shape[] = [{ d: stars(r, w, w / 5, 300), ink: 'sun', see: 0.7 }];
        // A planet with bands. Each band is the slice of the disc between two heights.
        const slice = (a: number, b: number) => {
            const [xa, xb] = [Math.sqrt(1 - a * a) * s, Math.sqrt(1 - b * b) * s];
            return `M${n(x - xa)} ${n(y + a * s)}L${n(x + xa)} ${n(y + a * s)}A${n(s)} ${n(s)} 0 0 1 ${n(x + xb)} ${n(y + b * s)}L${n(x - xb)} ${n(y + b * s)}A${n(s)} ${n(s)} 0 0 1 ${n(x - xa)} ${n(y + a * s)}z`;
        };
        out.push({ d: disc(x, y, s + 26), ink: 'life', see: 0.08 }, { d: disc(x, y, s), ink: 'life', see: 0.85 });
        out.push({ d: slice(-0.72, -0.5) + slice(-0.2, 0.02) + slice(0.12, 0.2) + slice(0.5, 0.74), ink: 'sun', see: 0.3 });
        out.push({ d: `M${n(x + s * 0.18)} ${n(y - s * 0.984)}A${n(s)} ${n(s)} 0 1 1 ${n(x - s * 0.7)} ${n(y + s * 0.714)}A${n(s * 1.15)} ${n(s * 1.15)} 0 0 0 ${n(x + s * 0.18)} ${n(y - s * 0.984)}z`, ink: 0, see: 0.45 });
        const ring = (a: number, b: number) => `M${n(x - s * a)} ${n(y + 12)}C${n(x - s * a)} ${n(y + s * 0.42)} ${n(x + s * a)} ${n(y + s * 0.2)} ${n(x + s * a)} ${n(y - 20)}C${n(x + s * b)} ${n(y + s * 0.1)} ${n(x - s * b)} ${n(y + s * 0.3)} ${n(x - s * a)} ${n(y + 12)}z`;
        out.push({ d: ring(1.75, 1.45), ink: 'sun', see: 0.85 });
        const [mx, my] = [w * between(r, 0.12, 0.3), between(r, 60, 100)];
        out.push({ d: disc(mx, my, 17), ink: 46 }, { d: disc(mx - 5, my - 4, 4) + disc(mx + 6, my + 5, 3), ink: 30 });
        out.push({ d: hill(w, land(r, 272, 22)), ink: 52 });
        // Domes and a rocket on the moon in front.
        const near = land(r, 306, 12, 0.4);
        const b = w * between(r, 0.18, 0.36);
        const g = near(b + 40) + 10;
        const dome = (dx: number, size: number) => `M${n(b + dx - size)} ${n(g)}a${size} ${size} 0 0 1 ${size * 2} 0z`;
        out.push({ d: dome(0, 34) + dome(62, 24) + rect(b + 20, g - 11, 32, 12), ink: 74 }, { d: rect(b - 16, g - 15, 7, 7) + rect(b - 3, g - 15, 7, 7) + rect(b + 10, g - 15, 7, 7) + rect(b + 58, g - 12, 7, 6), ink: 'lamp' });
        const k = b + 122;
        const kg = near(k) + 6;
        out.push({ d: `M${n(k - 11)} ${n(kg - 12)}v-46q0 -24 11 -36q11 12 11 36v46z`, ink: 80 }, { d: poly([k - 11, kg - 34], [k - 22, kg - 4], [k - 11, kg - 12]) + poly([k + 11, kg - 34], [k + 22, kg - 4], [k + 11, kg - 12]) + rect(k - 11, kg - 62, 22, 4), ink: 'life' }, { d: disc(k, kg - 50, 5), ink: 'lamp', move: 'blink' });
        out.push({ d: hill(w, near), ink: 88 }, { d: Array.from({ length: Math.ceil(w / 90) }, () => disc(r() * w, between(r, 322, 350), between(r, 8, 24), between(r, 2.5, 5))).join(''), ink: 72 });
        return out;
    },
    cavern(r, w) {
        const out: Shape[] = [];
        const teeth = (y: number, high: number, wide: number, up: boolean) => {
            let d = up ? `M0 ${H}L0 ${y}` : `M0 0L0 ${y}`;
            for (let x = 0; x < w + wide; ) {
                const b = between(r, wide * 0.6, wide * 1.4);
                const tip = y + (up ? -1 : 1) * between(r, high * 0.25, high);
                d += `L${n(x + b * 0.3)} ${n(y + (up ? -1 : 1) * high * 0.1)}L${n(x + b * 0.5)} ${n(tip)}L${n(x + b * 0.66)} ${n(y + (up ? -1 : 1) * high * 0.12)}L${n(x + b)} ${n(y)}`;
                x += b;
            }
            return `${d}V${up ? H : 0}z`;
        };
        const c = w * between(r, 0.55, 0.72);
        out.push({ d: disc(c, 170, 150, 104), ink: 'life', see: 0.09 }, { d: disc(c, 176, 92, 66), ink: 'life', see: 0.13 });
        out.push({ d: teeth(62, 100, 70, false), ink: 24 }, { d: teeth(272, 90, 80, true), ink: 30 });
        out.push({ d: rect(0, 286, w, 80), ink: 'life', see: 0.3 }, { d: Array.from({ length: Math.round(w / 40) }, () => rect(r() * w, between(r, 292, 330), between(r, 16, 60), 2)).join(''), ink: 'sun', see: 0.35 });
        const crystal = (x: number, y: number, s: number, lean: number) => {
            const tip: [number, number] = [x + lean * s, y - s];
            const [a, b, m]: [number, number][] = [[x - s * 0.17 + lean * s * 0.75, y - s * 0.76], [x + s * 0.17 + lean * s * 0.75, y - s * 0.72], [x + s * 0.03 + lean * s * 0.75, y - s * 0.66]];
            return { body: poly([x - s * 0.15, y], a, tip, b, [x + s * 0.15, y]), face: poly([x + s * 0.03, y], m, tip, b, [x + s * 0.15, y]) };
        };
        for (const [x0, y0, size] of [[c - 20, 290, 116], [w * between(r, 0.12, 0.3), 306, 78], [w * between(r, 0.84, 0.95), 316, 66]] as const) {
            const group = [[-0.42, 0.55, -0.34], [0.4, 0.62, 0.3], [-0.16, 0.84, -0.12], [0.14, 1, 0.08]].map(([dx, s, lean]) => crystal(x0 + dx * size, y0, size * s, lean));
            for (const { body, face } of group) out.push({ d: body, ink: 'life' }, { d: face, ink: 0, see: 0.32 });
        }
        out.push({ d: teeth(26, 74, 96, false), ink: 62 });
        const near = teeth(330, 66, 110, true);
        out.push({ d: near, ink: 88 });
        // Mushrooms that glow.
        let stems = '';
        let caps = '';
        for (let x = between(r, 10, 60); x < w; x += between(r, 60, 150)) {
            const s = between(r, 12, 24);
            stems += rect(x - s * 0.12, 340 - s * 1.2, s * 0.24, s * 1.6);
            caps += `M${n(x - s * 0.8)} ${n(340 - s)}a${n(s * 0.8)} ${n(s * 0.72)} 0 0 1 ${n(s * 1.6)} 0z`;
        }
        out.push({ d: stems, ink: 70 }, { d: caps, ink: 'lamp', move: 'blink' });
        return out;
    },
    works(r, w) {
        const out: Shape[] = [...sun(r, w), { d: hill(w, land(r, 226, 26)), ink: 18 }];
        const puffs = (x: number, y: number) => Array.from({ length: 5 }, (_, i) => disc(x + 6 + i * 17 + between(r, -3, 3), y - 8 - i * 9, 8 + i * 3.4)).join('');
        for (const [ground, ink, s] of [[256, 40, 0.8], [306, 74, 1.15]] as const) {
            let walls = rect(0, ground, w, H);
            let smoke = '';
            let lamps = '';
            let marks = '';
            for (let x = between(r, -30, 10); x < w; ) {
                const kind = Math.floor(r() * 4);
                const b = [96, 76, 70, 88][kind] * s;
                if (kind === 0) {
                    const h = 44 * s;
                    walls += rect(x, ground - h, b, h);
                    for (let i = 0; i < 3; i++) walls += poly([x + (i * b) / 3, ground - h], [x + (i * b) / 3, ground - h - 18 * s], [x + ((i + 1) * b) / 3, ground - h]);
                    for (let i = 0; i < 6; i++) if (r() > 0.25) lamps += rect(x + b * (0.08 + i * 0.15), ground - h * 0.62, b * 0.08, h * 0.22);
                } else if (kind === 1) {
                    for (const [at, high] of [[0.18, 116], [0.58, 96]]) {
                        walls += poly([x + b * at, ground], [x + b * at + 4 * s, ground - high * s], [x + b * at + 16 * s, ground - high * s], [x + b * at + 20 * s, ground]);
                        marks += rect(x + b * at + 3 * s, ground - (high - 10) * s, 14 * s, 6 * s);
                        smoke += puffs(x + b * at + 8 * s, ground - high * s);
                    }
                    walls += rect(x, ground - 24 * s, b, 24 * s);
                } else if (kind === 2) {
                    for (const at of [0, 0.52]) walls += `M${n(x + b * at)} ${n(ground)}v${n(-54 * s)}a${n(b * 0.22)} ${n(12 * s)} 0 0 1 ${n(b * 0.44)} 0v${n(54 * s)}z`;
                    marks += rect(x, ground - 42 * s, b * 0.44, 5 * s) + rect(x + b * 0.52, ground - 42 * s, b * 0.44, 5 * s);
                } else {
                    // A crane.
                    walls += rect(x + b * 0.28, ground - 104 * s, 6 * s, 104 * s) + poly([x, ground - 100 * s], [x, ground - 106 * s], [x + b * 0.3, ground - 118 * s], [x + b, ground - 105 * s], [x + b, ground - 100 * s]) + rect(x + b * 0.82, ground - 100 * s, 1.6, 34 * s) + rect(x + b * 0.74, ground - 68 * s, 14 * s, 11 * s);
                }
                x += b + between(r, 6, 22);
            }
            out.push({ d: smoke, ink: ink === 40 ? 14 : 30, see: 0.9, move: 'drift' }, { d: walls, ink }, { d: marks, ink: 'life', see: 0.85 }, { d: lamps, ink: 'lamp' });
        }
        // A belt with boxes in front.
        out.push({ d: rect(0, 332, w, 8) + Array.from({ length: Math.ceil(w / 70) }, (_, i) => rect(i * 70 + 20, 340, 7, 20)).join(''), ink: 98 });
        out.push({ d: Array.from({ length: Math.ceil(w / 80) }, (_, i) => rect(i * 80 + between(r, 0, 40), 314, 18, 18)).join(''), ink: 'life' });
        return out;
    },
    signal(r, w) {
        const out: Shape[] = [{ d: stars(r, w, w / 10, 180), ink: 'sun', see: 0.6 }];
        const x = w * between(r, 0.6, 0.74);
        for (const [size, see] of [[190, 0.07], [142, 0.1], [96, 0.15], [54, 0.24]] as const) out.push({ d: disc(x, 96, size), ink: 'life', see });
        out.push({ d: disc(x, 96, 9), ink: 'sun', move: 'blink' }, { d: hill(w, land(r, 250, 34)), ink: 26 });
        const hills = land(r, 276, 24);
        out.push({ d: mast(x, hills(x) + 6, hills(x) - 98, 24), ink: 78, line: 2.6 });
        // Dishes that listen.
        let dishes = '';
        for (let at = between(r, 20, 60); at < w; at += between(r, 90, 150)) {
            if (Math.abs(at - x) < 60) continue;
            const s = between(r, 18, 30);
            const y = hills(at);
            dishes += poly([at - s * 0.35, y + 6], [at, y - s], [at + s * 0.35, y + 6]) + `M${n(at - s * 0.7)} ${n(y - s * 1.75)}A${n(s)} ${n(s)} 0 0 0 ${n(at + s * 0.8)} ${n(y - s * 0.75)}z` + poly([at + s * 0.02, y - s * 1.2], [at + s * 0.5, y - s * 1.85], [at + s * 0.12, y - s * 1.1]);
        }
        out.push({ d: dishes, ink: 64 }, { d: hill(w, hills), ink: 52 });
        // Racks with lamps, like a machine room under the open sky.
        let racks = '';
        let lamps = '';
        let more = '';
        for (let at = -6; at < w; at += between(r, 44, 62)) {
            const [b, y] = [between(r, 34, 44), between(r, 268, 306)];
            racks += rect(at, y, b, H - y);
            for (let ly = y + 8; ly < H; ly += 11) for (let lx = at + 6; lx < at + b - 7; lx += 8) if (r() > 0.45) r() > 0.6 ? (more += rect(lx, ly, 4, 4)) : (lamps += rect(lx, ly, 4, 4));
        }
        out.push({ d: racks, ink: 88 }, { d: lamps, ink: 'lamp' }, { d: more, ink: 'life', move: 'blink' });
        return out;
    },
    circuit(r, w) {
        const out: Shape[] = [...sun(r, w), { d: clouds(r, w, w / 160), ink: 12, move: 'drift' }, { d: hill(w, land(r, 176, 36)), ink: 22 }, { d: hill(w, land(r, 206, 20)), ink: 36 }];
        // Stands with people.
        const s = w * between(r, 0.08, 0.2);
        out.push({ d: poly([s, 226], [s, 176], [s + 190, 196], [s + 190, 226]), ink: 56 }, { d: poly([s - 10, 168], [s - 10, 160], [s + 200, 184], [s + 200, 190]), ink: 74 });
        let crowd = '';
        for (let i = 0; i < 70; i++) {
            const px = between(r, 6, 182);
            crowd += rect(s + px, between(r, 182 + px * 0.1, 216), 3.4, 3.4);
        }
        out.push({ d: crowd, ink: 'lamp', see: 0.85 }, { d: rect(0, 222, w, 140), ink: 'life', see: 0.55 });
        // The road comes over the hill and turns towards you.
        const m = w * between(r, 0.6, 0.74);
        const road = (grow: number) => `M${n(m - 9 - grow * 0.1)} 222C${n(m - 80 - grow)} 250 ${n(m + 110 - grow)} 262 ${n(m - 60 - grow)} 300C${n(m - 130 - grow)} 318 ${n(m - 210 - grow * 1.6)} 336 ${n(m - 270 - grow * 2)} ${H}H${n(m + 150 + grow * 2)}C${n(m + 150 + grow)} 330 ${n(m + 190 + grow)} 300 ${n(m + 150 + grow)} 272C${n(m + 110 + grow)} 246 ${n(m - 20 + grow * 0.5)} 246 ${n(m + 9 + grow * 0.1)} 222z`;
        out.push({ d: road(13), ink: 'sun' }, { d: road(0), ink: 82 });
        let dash = '';
        for (const [a, b, c, d2, e] of [[m - 3, 232, m + 6, 238, 3], [m + 22, 250, m + 38, 258, 5], [m + 40, 274, m + 34, 288, 8], [m + 10, 306, m - 12, 324, 12], [m - 34, 338, m - 58, H, 17]]) dash += poly([a, b], [a + e, b], [c + e * 1.3, d2], [c, d2]);
        out.push({ d: dash, ink: 'sun', see: 0.7 });
        const flags = Array.from({ length: Math.ceil(w / 110) }, (_, i) => i * 110 + between(r, 0, 50)).filter((x) => x < m - 60 || x > m + 80);
        out.push({ d: flags.map((x) => rect(x, 190, 2, 44)).join(''), ink: 80 }, { d: flags.map((x) => poly([x + 2, 190], [x + 26, 196], [x + 2, 204])).join(''), ink: 'lamp' });
        return out;
    },
    ...lands,
};

export function world(scene: Scene, seed: string, width: number): Shape[] {
    return draw[scene](random(hash(`${scene}:${seed}`)), width).filter((shape) => shape.d);
}
