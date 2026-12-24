/** The pens the worlds are drawn with: numbers in, flat paths out. */
export type Ink =
    /** 0 is the sky, 100 the ground right in front. */
    | number
    /** The sun, or the moon at night. */
    | 'sun'
    /** What lives and grows. */
    | 'life'
    /** Windows and lamps. They go out when the server stops. */
    | 'lamp';
/** How a shape lives. Slow, only on large pictures and under the mouse, and never while the server is off; see scripts/manifest.mjs. */
export type Move = 'drift' | 'bob' | 'blink' | 'fly' | 'ride' | 'rise' | 'sway' | 'turn';
export interface Shape {
    readonly d: string;
    readonly ink: Ink;
    readonly see?: number;
    readonly line?: number;
    readonly move?: Move;
}
export const H = 360;

export type Random = () => number;
export function hash(text: string): number {
    let value = 2166136261;
    for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
    return value >>> 0;
}
export function random(seed: number): Random {
    let state = seed || 1;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const n = (value: number) => String(Math.round(value * 10) / 10);
export const rect = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
export const poly = (...points: (readonly [number, number])[]) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}z`;
/** Every outline runs clockwise, so those in one path add up instead of cutting holes. */
export const disc = (x: number, y: number, r: number, ry = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(ry)} 0 1 1 ${n(r * 2)} 0a${n(r)} ${n(ry)} 0 1 1 ${n(-r * 2)} 0z`;
export const between = (r: Random, low: number, high: number) => low + r() * (high - low);

/** The height of a landscape at every place: slow hills with smaller ones on top. */
export function land(r: Random, base: number, high: number, rough = 0.5) {
    const waves = Array.from({ length: 5 }, (_, i) => ({ f: ((i + 1) ** 1.7 * between(r, 0.7, 1.3)) / 190, p: r() * 7, a: rough ** i }));
    const sum = waves.reduce((all, wave) => all + wave.a, 0);
    return (x: number) => base - (high * waves.reduce((all, { f, p, a }) => all + Math.sin(x * f + p) * a, 0)) / sum;
}
export function hill(w: number, at: (x: number) => number, step = 8) {
    let d = `M0 ${H}`;
    for (let x = 0; x <= w + step; x += step) d += `L${n(x)} ${n(at(x))}`;
    return `${d}L${n(w + step)} ${H}z`;
}
export function stairs(w: number, at: (x: number) => number, size: number) {
    let d = `M0 ${H}`;
    for (let x = 0; x < w; x += size) d += `V${n(Math.round(at(x) / size) * size)}h${size}`;
    return `${d}V${H}z`;
}
/** Peaks: up and down between points that are far apart, broken a little on the way. */
export function peaks(r: Random, w: number, base: number, high: number, wide: number) {
    const points: [number, number][] = [];
    const caps: [number, number][][] = [];
    for (let x = -wide * r(); x < w + wide; ) {
        const step = between(r, wide * 0.7, wide * 1.3);
        const top = base - between(r, high * 0.5, high);
        const [left, tip, right] = [x, x + step * between(r, 0.4, 0.6), x + step];
        const low = base - between(r, 0, high * 0.18);
        points.push([left, low], [tip - step * 0.17, top + (base - top) * 0.42], [tip, top], [tip + step * 0.14, top + (base - top) * 0.3], [tip + step * 0.24, top + (base - top) * 0.52]);
        const s = (base - top) * 0.2;
        caps.push([[tip, top], [tip + step * 0.093, top + s], [tip + step * 0.04, top + s * 0.72], [tip - step * 0.01, top + s * 1.25], [tip - step * 0.05, top + s * 0.8], [tip - step * 0.095, top + s * 1.15]]);
        x = right;
    }
    return { rock: poly([0, H], ...points, [w + wide, H]), snow: caps.map((cap) => poly(...cap)).join('') };
}
export const pine = (x: number, y: number, s: number) =>
    `${rect(x - s * 0.05, y - s * 0.16, s * 0.1, s * 0.2)}${poly([x, y - s], [x + s * 0.17, y - s * 0.62], [x + s * 0.1, y - s * 0.62], [x + s * 0.25, y - s * 0.34], [x + s * 0.15, y - s * 0.34], [x + s * 0.32, y - s * 0.1], [x - s * 0.32, y - s * 0.1], [x - s * 0.15, y - s * 0.34], [x - s * 0.25, y - s * 0.34], [x - s * 0.1, y - s * 0.62], [x - s * 0.17, y - s * 0.62])}`;
/** A tower of beams that gets narrow at its top. */
export function mast(x: number, y: number, h: number, wide: number) {
    let d = `M${n(x - wide)} ${n(y)}L${n(x)} ${n(y - h)}L${n(x + wide)} ${n(y)}`;
    const parts = 6;
    for (let i = 0; i < parts; i++) {
        const [a, b] = [i / parts, (i + 1) / parts];
        const side = i % 2 ? 1 : -1;
        d += `M${n(x + side * wide * (1 - a))} ${n(y - h * a)}L${n(x - side * wide * (1 - b))} ${n(y - h * b)}`;
    }
    return d;
}
export function stars(r: Random, w: number, count: number, low: number) {
    return Array.from({ length: count }, () => {
        const s = between(r, 1, 2.6);
        return rect(r() * w, r() * low, s, s);
    }).join('');
}
export function sun(r: Random, w: number, square = false): Shape[] {
    const [x, y, s] = [between(r, 0.58, 0.82) * w, between(r, 74, 120) + (w > 1200 ? 48 : 0), between(r, 30, 42)];
    const at = (grow: number) => (square ? rect(x - s - grow, y - s - grow, (s + grow) * 2, (s + grow) * 2) : disc(x, y, s + grow));
    return [
        { d: at(44), ink: 'sun', see: 0.1 },
        { d: at(20), ink: 'sun', see: 0.16 },
        { d: at(0), ink: 'sun' },
    ];
}
export function clouds(r: Random, w: number, count: number, size = 0) {
    return Array.from({ length: count }, () => {
        const [x, y, long] = [r() * w, between(r, 34, 150), between(r, 50, 120)];
        if (size) return rect(x, y, Math.round(long / size) * size, size) + rect(x + size * 2, y - size, Math.round(long / size / 2) * size, size);
        const pill = (px: number, py: number, l: number, h: number) => `M${n(px)} ${n(py)}h${n(l)}a${h / 2} ${h / 2} 0 0 1 0 ${h}h${n(-l)}a${h / 2} ${h / 2} 0 0 1 0 ${-h}z`;
        return pill(x, y, long, 9) + pill(x + long * 0.25, y - 8, long * 0.45, 9) + pill(x - long * 0.12, y + 8, long * 0.6, 7);
    }).join('');
}
export type Point = readonly [number, number];
/** A closed outline that runs softly through its points. `tight` 0 is all straight. */
export function soft(points: readonly Point[], tight = 1): string {
    const at = (i: number) => points[(i + points.length) % points.length];
    let d = `M${n(at(0)[0])} ${n(at(0)[1])}`;
    points.forEach((b, i) => {
        const [a, c, e] = [at(i - 1), at(i + 1), at(i + 2)];
        const k = tight / 6;
        d += `C${n(b[0] + (c[0] - a[0]) * k)} ${n(b[1] + (c[1] - a[1]) * k)} ${n(c[0] - (e[0] - b[0]) * k)} ${n(c[1] - (e[1] - b[1]) * k)} ${n(c[0])} ${n(c[1])}`;
    });
    return `${d}z`;
}
/** Puts an outline somewhere: its points are written with the ground at 0 and up as plus. A size below 0 turns it round. */
export const place = (points: readonly Point[], x: number, y: number, s: number, flip = 1): Point[] => {
    const out = points.map(([px, py]): Point => [x + px * s * flip, y - py * s]);
    return flip < 0 ? out.reverse() : out;
};
/** A box with round corners. */
export function pad(x: number, y: number, w: number, h: number, r = 3): string {
    const c = Math.min(r, w / 2, h / 2);
    const turn = (dx: number, dy: number) => `a${n(c)} ${n(c)} 0 0 1 ${n(dx)} ${n(dy)}`;
    return `M${n(x + c)} ${n(y)}h${n(w - c * 2)}${turn(c, c)}v${n(h - c * 2)}${turn(-c, c)}h${n(c * 2 - w)}${turn(-c, -c)}v${n(c * 2 - h)}${turn(c, -c)}z`;
}
/** A disc with a hole: two outlines in opposite directions. */
export const ring = (x: number, y: number, r: number, inner: number) => `${disc(x, y, r)}M${n(x - inner)} ${n(y)}a${n(inner)} ${n(inner)} 0 1 0 ${n(inner * 2)} 0a${n(inner)} ${n(inner)} 0 1 0 ${n(-inner * 2)} 0z`;
/** A stroke that is thick at its start and thin at its end, bent by `bend`. */
export function reed(x: number, y: number, ex: number, ey: number, wide: number, bend = 0): string {
    const [dx, dy] = [ex - x, ey - y];
    const l = Math.hypot(dx, dy) || 1;
    const [nx, ny] = [(dy / l) * wide, (-dx / l) * wide];
    const [mx, my] = [x + dx / 2 - (dy / l) * bend, y + dy / 2 + (dx / l) * bend];
    return `M${n(x + nx / 2)} ${n(y + ny / 2)}Q${n(mx + nx / 3)} ${n(my + ny / 3)} ${n(ex)} ${n(ey)}Q${n(mx - nx / 3)} ${n(my - ny / 3)} ${n(x - nx / 2)} ${n(y - ny / 2)}z`;
}
export const bird = (x: number, y: number, s: number) =>
    `M${n(x)} ${n(y)}Q${n(x - s * 0.4)} ${n(y - s * 0.62)} ${n(x - s)} ${n(y - s * 0.34)}Q${n(x - s * 0.45)} ${n(y - s * 0.38)} ${n(x)} ${n(y + s * 0.16)}Q${n(x + s * 0.45)} ${n(y - s * 0.38)} ${n(x + s)} ${n(y - s * 0.34)}Q${n(x + s * 0.4)} ${n(y - s * 0.62)} ${n(x)} ${n(y)}z`;
export const birds = (r: Random, w: number, count: number, low: number, high: number, size = 9) => {
    const [x, y] = [w * between(r, 0.3, 0.6), between(r, low, high)];
    return Array.from({ length: count }, (_, i) => bird(x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * between(r, 16, 26), y + Math.ceil(i / 2) * between(r, 5, 12), size * between(r, 0.6, 1.1))).join('');
};
/** Heaped clouds with a flat foot. */
export function heaps(r: Random, w: number, count: number, low: number, high: number, size: number) {
    const all = Math.max(2, Math.round(count));
    return Array.from({ length: all }, (_, i) => {
        const [x, y, s] = [((i + between(r, 0.1, 0.9)) / all) * w, between(r, low, high), size * between(r, 0.6, 1.2)];
        return `M${n(x - s * 1.5)} ${n(y)}a${n(s * 0.42)} ${n(s * 0.42)} 0 0 1 ${n(s * 0.36)} ${n(-s * 0.7)}a${n(s * 0.7)} ${n(s * 0.7)} 0 0 1 ${n(s * 1.18)} ${n(-s * 0.42)}a${n(s * 0.55)} ${n(s * 0.55)} 0 0 1 ${n(s * 0.92)} ${n(s * 0.42)}a${n(s * 0.38)} ${n(s * 0.38)} 0 0 1 ${n(s * 0.34)} ${n(s * 0.7)}z`;
    }).join('');
}
/** Long flat banks of mist. */
export const mist = (r: Random, w: number, y: number, high: number, count: number) =>
    Array.from({ length: count }, () => {
        const [long, h] = [between(r, 160, 380), between(r, high * 0.4, high)];
        return pad(r() * (w + 100) - 150, y + between(r, -high, high), long, h, h / 2);
    }).join('');
/** Where the large things of a picture stand. One is always near the middle, because narrow places only show that. */
export const heroes = (r: Random, w: number, many = false): number[] => (w < 1300 || !many ? [w * between(r, w < 1300 ? 0.42 : 0.44, w < 1300 ? 0.62 : 0.57)] : [0.2, 0.5, 0.82].map((at) => w * (at + between(r, -0.05, 0.05))));
export const steps = (r: Random, w: number, low: number, high: number, start = 0): number[] => {
    const out: number[] = [];
    for (let x = start; x < w; x += between(r, low, high)) out.push(x);
    return out;
};
