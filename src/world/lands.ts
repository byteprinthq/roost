import { H, between, bird, birds, clouds, disc, heaps, heroes, hill, land, mist, n, pad, peaks, pine, place, poly, rect, reed, ring, soft, stars, steps, sun, type Point, type Random, type Shape } from './pen';

/** Outlines that are used more than once: the ground is 0, up is plus, about one unit large. */
const longneck: readonly Point[] = [[-1.02, 0.1], [-0.8, 0.27], [-0.5, 0.45], [-0.16, 0.55], [0.16, 0.5], [0.36, 0.56], [0.52, 0.8], [0.62, 1.02], [0.74, 1.09], [0.9, 1.03], [0.88, 0.97], [0.74, 0.95], [0.68, 0.76], [0.54, 0.48], [0.38, 0.26], [0.1, 0.2], [-0.2, 0.2], [-0.46, 0.27], [-0.72, 0.17]];
const legs = (x: number, y: number, s: number, flip: number) => [-0.36, -0.2, 0.18, 0.34].map((at) => poly(...place([[at - 0.05, 0], [at - 0.075, 0.34], [at + 0.075, 0.34], [at + 0.05, 0]], x, y, s, flip))).join('');
/** A crown of leaves: discs that grow into each other. */
const crown = (r: Random, x: number, y: number, s: number) => [[0, -0.3, 0.56], [-0.5, 0, 0.42], [0.5, 0.02, 0.42], [-0.24, 0.12, 0.42], [0.26, 0.14, 0.4]].map(([dx, dy, size]) => disc(x + dx * s, y + dy * s, size * s * between(r, 0.92, 1.1))).join('');
const palm = (r: Random, x: number, y: number, s: number) => {
    const lean = between(r, -0.3, 0.3) * s;
    let d = reed(x, y, x + lean, y - s, s * 0.09, lean * 0.4);
    for (const [a, b] of [[-0.6, 0.05], [-0.48, -0.2], [-0.14, -0.32], [0.24, -0.3], [0.52, -0.16], [0.6, 0.1], [-0.36, 0.26], [0.38, 0.28]]) d += reed(x + lean, y - s, x + lean + a * s, y - s + b * s, s * 0.09, a * s * 0.32);
    return d;
};
/** A tree without leaves. Every branch splits, each part thinner. */
function bare(r: Random, x: number, y: number, size: number, angle = -Math.PI / 2, wide = size * 0.2): string {
    const [ex, ey] = [x + Math.cos(angle) * size, y + Math.sin(angle) * size];
    const [nx, ny] = [Math.sin(angle) * wide * 0.5, -Math.cos(angle) * wide * 0.5];
    const d = poly([x + nx, y + ny], [ex + nx * 0.6, ey + ny * 0.6], [ex - nx * 0.6, ey - ny * 0.6], [x - nx, y - ny]);
    if (size < 7) return d;
    return d + bare(r, ex, ey, size * between(r, 0.6, 0.78), angle - between(r, 0.25, 0.65), wide * 0.6) + bare(r, ex, ey, size * between(r, 0.58, 0.74), angle + between(r, 0.25, 0.7), wide * 0.58);
}
/** A wall with teeth. */
const teeth = (x: number, y: number, w: number, h: number, s: number) => {
    const count = Math.max(2, Math.round(w / (s * 2)));
    const step = w / (count * 2 - 1);
    return rect(x, y, w, h) + Array.from({ length: count }, (_, i) => rect(x + i * step * 2, y - s, step, s + 1)).join('');
};
const ripples = (r: Random, w: number, low: number, high: number, every = 34) => Array.from({ length: Math.round(w / every) }, () => pad(r() * w, between(r, low, high), between(r, 14, 62), 2, 1)).join('');

export const lands = {
    isle(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: heaps(r, w, w / 260, 128, 176, 26), ink: 'sun', see: 0.4, move: 'drift' }];
        const v = w * between(r, 0.16, 0.3);
        out.push(
            { d: disc(v + 4, 92, 12) + disc(v + 20, 80, 17) + disc(v + 42, 70, 14) + disc(v + 60, 62, 9), ink: 10, move: 'drift' },
            { d: `M${n(v - 170)} 212Q${n(v - 60)} 190 ${n(v - 22)} 112L${n(v - 8)} 117L${n(v + 6)} 112L${n(v + 20)} 116Q${n(v + 62)} 192 ${n(v + 190)} 212z`, ink: 20 },
            { d: poly([v - 22, 112], [v - 8, 117], [v + 6, 112], [v + 20, 116], [v + 27, 134], [v + 14, 128], [v + 9, 152], [v, 130], [v - 9, 142], [v - 16, 126]), ink: 'lamp', see: 0.85 }
        );
        // Rocks far out, green on top.
        let far = '';
        let green = '';
        for (const x of steps(r, w, 110, 230, between(r, 10, 90))) {
            const [b, h] = [between(r, 18, 44), between(r, 26, 74)];
            far += `M${n(x - b)} 214Q${n(x - b * 0.7)} ${n(214 - h * 0.5)} ${n(x - b * 0.82)} ${n(214 - h)}H${n(x + b * 0.78)}Q${n(x + b * 0.62)} ${n(214 - h * 0.4)} ${n(x + b)} 214z`;
            green += disc(x - b * 0.45, 214 - h, b * 0.5, b * 0.3) + disc(x + b * 0.2, 214 - h - 2, b * 0.66, b * 0.38);
        }
        out.push({ d: far, ink: 34 }, { d: green, ink: 'life', see: 0.62 });
        out.push({ d: rect(0, 212, w, 150), ink: 'life', see: 0.5 }, { d: rect(0, 212, w, 150), ink: 46, see: 0.55 }, { d: ripples(r, w, 218, 282), ink: 'sun', see: 0.45, move: 'sway' });
        // The island of the great ones.
        const at = land(r, 268, 9);
        const middle = heroes(r, w, true);
        out.push({ d: birds(r, w, 5, 66, 104, 13), ink: 62, move: 'fly' });
        for (const x of middle) {
            const isle = (px: number) => 292 - Math.max(0, 1 - ((px - x) / 190) ** 2) * (292 - at(px)) * 1.5;
            let trees = '';
            for (const dx of [-140, -112, 104, 128, 152]) trees += palm(r, x + dx, isle(x + dx) + 3, between(r, 46, 74));
            const flip = r() > 0.5 ? 1 : -1;
            const [big, small] = [x - 14 * flip, x + 66 * flip];
            out.push(
                { d: `${Array.from({ length: 49 }, (_, i) => `${i ? 'L' : 'M'}${n(x - 192 + i * 8)} ${n(isle(x - 192 + i * 8))}`).join('')}Q${n(x + 110)} 304 ${n(x)} 303Q${n(x - 110)} 304 ${n(x - 192)} 292z`, ink: 62 },
                { d: trees, ink: 70 },
                { d: soft(place(longneck, big, isle(big) + 1, 92, flip)) + legs(big, isle(big) + 3, 92, flip), ink: 78 },
                { d: soft(place(longneck, small, isle(small) + 1, 42, flip)) + legs(small, isle(small) + 3, 42, flip), ink: 72 },
                { d: `M${n(x - 208)} 291Q${n(x)} 308 ${n(x + 208)} 291Q${n(x)} 316 ${n(x - 208)} 291z`, ink: 'sun', see: 0.55 }
            );
        }
        const near = land(r, 330, 10);
        let front = hill(w, near);
        // Nothing stands in front of the great ones.
        for (const x of steps(r, w, 110, 230, between(r, -10, 40))) if (!middle.some((m) => Math.abs(m - x) < 150)) front += palm(r, x, near(x) + 8, between(r, 104, 158));
        let ferns = '';
        for (const x of steps(r, w, 18, 42)) for (const lean of [-1, -0.5, 0, 0.5, 1]) ferns += reed(x, H + 2, x + lean * 30, H - between(r, 26, 44) + Math.abs(lean) * 14, 7, lean * 9);
        out.push({ d: front, ink: 92 }, { d: ferns, ink: 'life', see: 0.8 });
        return out;
    },

    meadow(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: heaps(r, w, w / 240, 104, 150, 40), ink: 'sun', see: 0.55, move: 'drift' }, { d: heaps(r, w, w / 200, 168, 196, 34), ink: 'sun', see: 0.35 }];
        out.push({ d: hill(w, land(r, 206, 24)), ink: 18 });
        const wood = land(r, 230, 14);
        let trees = '';
        for (const x of steps(r, w, 20, 74)) trees += crown(r, x, wood(x) - 8, between(r, 13, 24));
        out.push({ d: trees, ink: 'life', see: 0.55 }, { d: hill(w, wood), ink: 'life', see: 0.62 });
        const mid = land(r, 268, 16);
        out.push({ d: hill(w, mid), ink: 40 }, { d: hill(w, (x) => mid(x) + 7), ink: 'life', see: 0.72 });
        for (const x of heroes(r, w, true)) {
            // An old tree with a door and a window in it.
            const [tx, y] = [x - 74, mid(x - 74) + 8];
            out.push(
                { d: crown(r, tx, y - 112, 62) + crown(r, tx - 34, y - 84, 34) + crown(r, tx + 40, y - 86, 36), ink: 'life' },
                { d: crown(r, tx + 14, y - 92, 40) + crown(r, tx - 30, y - 74, 24), ink: 52, see: 0.4 },
                { d: `M${n(tx - 34)} ${n(y + 4)}Q${n(tx - 15)} ${n(y - 10)} ${n(tx - 15)} ${n(y - 44)}Q${n(tx - 16)} ${n(y - 62)} ${n(tx - 32)} ${n(y - 80)}L${n(tx - 22)} ${n(y - 80)}Q${n(tx - 4)} ${n(y - 62)} ${n(tx)} ${n(y - 62)}Q${n(tx + 6)} ${n(y - 64)} ${n(tx + 24)} ${n(y - 82)}L${n(tx + 32)} ${n(y - 80)}Q${n(tx + 16)} ${n(y - 60)} ${n(tx + 16)} ${n(y - 44)}Q${n(tx + 17)} ${n(y - 10)} ${n(tx + 38)} ${n(y + 4)}z`, ink: 74 },
                { d: `M${n(tx - 8)} ${n(y + 2)}v-17a8.5 8.5 0 0 1 17 0v17z`, ink: 94 },
                { d: disc(tx + 1, y - 44, 5.5), ink: 'lamp', move: 'blink' }
            );
        }
        const near = land(r, 314, 11);
        const top = (x: number) => near(x) + 2;
        // Small round ones who live here. Ours: a sprout, long ears, or a tail in the air.
        const body: Record<string, string> = { sun: '', lamp: '', ears: '' };
        let eyes = '';
        steps(r, w, 74, 150, between(r, 20, 70)).forEach((x, i) => {
            const s = between(r, 17, 26);
            const y = top(x) + 3;
            const coat = i % 2 ? 'sun' : 'lamp';
            body[coat] += soft(place([[-0.86, 0.12], [-0.8, 0.72], [-0.36, 1.18], [0.36, 1.18], [0.8, 0.72], [0.86, 0.12], [0.4, -0.04], [-0.4, -0.04]], x, y, s));
            if (i % 3 === 0) body.ears += reed(x, y - s * 1.1, x - s * 0.5, y - s * 1.75, s * 0.34, 5) + reed(x, y - s * 1.1, x + s * 0.55, y - s * 1.65, s * 0.34, -5);
            else if (i % 3 === 1) body[coat] += soft(place([[-0.62, 0.9], [-0.78, 1.7], [-0.52, 1.95], [-0.24, 1.1]], x, y, s)) + soft(place([[0.62, 0.9], [0.78, 1.7], [0.52, 1.95], [0.24, 1.1]], x, y, s));
            else body[coat] += soft(place([[0.6, 0.3], [1.2, 0.5], [1.3, 1.1], [1.02, 1.3], [1.04, 0.86], [0.66, 0.7]], x, y, s));
            eyes += disc(x - s * 0.32, y - s * 0.66, s * 0.085, s * 0.13) + disc(x + s * 0.32, y - s * 0.66, s * 0.085, s * 0.13);
        });
        out.push({ d: hill(w, near), ink: 66 }, { d: body.ears, ink: 'life', move: 'bob' }, { d: body.sun, ink: 'sun', move: 'bob' }, { d: body.lamp, ink: 'lamp', move: 'bob' }, { d: eyes, ink: 100, move: 'bob' });
        let blades = '';
        for (const x of steps(r, w, 5, 15)) blades += reed(x, near(x) + 12, x + between(r, -7, 7), near(x) - between(r, 0, 9), 5);
        const heads: Record<string, string> = { sun: '', lamp: '' };
        let stems = '';
        for (const x of steps(r, w, 12, 46)) {
            const [y, h, s] = [between(r, 338, 362), between(r, 13, 26), between(r, 2.4, 4.2)];
            stems += reed(x, y, x + 2, y - h, 2.4, 3);
            heads[r() > 0.5 ? 'sun' : 'lamp'] += [0, 1, 2, 3, 4].map((i) => disc(x + 2 + Math.cos(i * 1.257) * s, y - h + Math.sin(i * 1.257) * s, s * 0.74)).join('');
        }
        out.push({ d: blades, ink: 'life', see: 0.9 }, { d: hill(w, (x) => near(x) + 9), ink: 80 }, { d: stems, ink: 'life' }, { d: heads.sun, ink: 'sun', see: 0.9 }, { d: heads.lamp, ink: 'lamp', see: 0.9 });
        return out;
    },

    skyland(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: heaps(r, w, w / 230, 214, 262, 52), ink: 'sun', see: 0.35, move: 'drift' }];
        const rock = (x: number, y: number, b: number, deep: number) => {
            const under: Point[] = [[x - b, y]];
            for (const [at, down] of [[-0.78, 0.3], [-0.56, 0.34], [-0.42, 0.68], [-0.2, 0.62], [-0.02, 1], [0.16, 0.66], [0.4, 0.72], [0.56, 0.36], [0.8, 0.28]]) under.push([x + at * b, y + deep * down * between(r, 0.86, 1.12)]);
            return poly(...under, [x + b, y]);
        };
        const lawn = (x: number, y: number, b: number, high: number) => `M${n(x - b * 1.03)} ${n(y + 2)}Q${n(x - b * 0.6)} ${n(y - high)} ${n(x)} ${n(y - high * 0.8)}T${n(x + b * 1.03)} ${n(y + 2)}q${n(-b * 0.1)} ${n(high * 0.7)} ${n(-b * 0.26)} ${n(high * 0.2)}t${n(-b * 0.4)} ${n(high * 0.36)}t${n(-b * 0.5)} ${n(-high * 0.1)}t${n(-b * 0.46)} ${n(high * 0.2)}T${n(x - b * 1.03)} ${n(y + 2)}z`;
        // Far ones, small and pale.
        for (const [ink, low, high, size, gap] of [[16, 92, 150, 34, 150], [30, 128, 190, 52, 230]] as const) {
            let rocks = '';
            let lawns = '';
            for (const x of steps(r, w, gap * 0.7, gap * 1.4, between(r, -10, gap * 0.6))) {
                const [y, b] = [between(r, low, high), size * between(r, 0.7, 1.3)];
                rocks += rock(x, y, b, b * 1.05);
                lawns += lawn(x, y, b, b * 0.22) + crown(r, x + b * 0.3, y - b * 0.42, b * 0.26);
            }
            out.push({ d: rocks, ink, move: 'bob' }, { d: lawns, ink: 'life', see: ink / 60 + 0.12, move: 'bob' });
        }
        out.push({ d: birds(r, w, 5, 60, 96, 8), ink: 60, move: 'fly' });
        for (const x of heroes(r, w)) {
            const [y, b] = [between(r, 196, 212), between(r, 124, 142)];
            const t = x + b * 0.34;
            out.push(
                { d: poly([x - b * 0.58, y], [x - b * 0.42, y], [x - b * 0.44, H], [x - b * 0.6, H]), ink: 'sun', see: 0.55 },
                { d: rock(x, y, b, 124), ink: 58 },
                { d: poly([x + b * 0.1, y], [x + b, y], [x + b * 0.8, y + 36], [x + b * 0.56, y + 42], [x + b * 0.4, y + 84], [x + b * 0.16, y + 78], [x + b * 0.24, y + 30]), ink: 76, see: 0.55 },
                // A tower that watches over the clouds.
                { d: poly([t - 17, y + 2], [t - 13, y - 86], [t + 13, y - 86], [t + 17, y + 2]) + rect(t - 19, y - 96, 38, 12) + rect(t + 14, y - 34, 30, 36), ink: 82 },
                { d: poly([t - 24, y - 95], [t, y - 146], [t + 24, y - 95]) + poly([t + 8, y - 32], [t + 30, y - 54], [t + 52, y - 32]), ink: 96 },
                { d: pad(t - 4, y - 76, 8, 14, 4) + pad(t - 4, y - 46, 8, 12, 4) + pad(t + 25, y - 22, 9, 10, 2), ink: 'lamp' },
                { d: reed(x - b * 0.5, y, x - b * 0.52, y - 50, 9) + reed(x - b * 0.18, y, x - b * 0.16, y - 34, 7), ink: 80 },
                { d: lawn(x, y, b, 15) + crown(r, x - b * 0.52, y - 62, 34) + crown(r, x - b * 0.16, y - 40, 21), ink: 'life' }
            );
        }
        // Steps of stone lead to the edge you stand on.
        let stones = '';
        let tops = '';
        for (const x of steps(r, w, 84, 130, between(r, 0, 60))) {
            const [y, b] = [between(r, 272, 312), between(r, 16, 30)];
            stones += rock(x, y, b, b);
            tops += lawn(x, y, b, 6);
        }
        out.push({ d: stones, ink: 70, move: 'bob' }, { d: tops, ink: 'life', see: 0.9, move: 'bob' }, { d: heaps(r, w, w / 130, 352, 374, 40), ink: 'sun', see: 0.5, move: 'drift' });
        const near = land(r, 350, 8);
        let grass = hill(w, near);
        for (const x of steps(r, w, 8, 22)) grass += reed(x, near(x) + 6, x + between(r, -9, 9), near(x) - between(r, 6, 22), 5);
        out.push({ d: grass, ink: 92 });
        return out;
    },

    keep(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: clouds(r, w, w / 170), ink: 'sun', see: 0.4, move: 'drift' }];
        const range = peaks(r, w, 226, 92, 200);
        out.push({ d: range.rock, ink: 14 }, { d: range.snow, ink: 'sun', see: 0.4 }, { d: hill(w, land(r, 232, 16)), ink: 26 });
        const at = land(r, 268, 12);
        for (const x of heroes(r, w)) {
            const g = at(x) + 14;
            const tower = (tx: number, b: number, h: number) => ({ body: rect(tx - b, g - h, b * 2, h + 20) + teeth(tx - b * 1.22, g - h - 8, b * 2.44, 12, 6), roof: poly([tx - b * 1.1, g - h - 13], [tx, g - h - 13 - b * 2.5], [tx + b * 1.1, g - h - 13]) });
            const back = [tower(x - 34, 17, 134), tower(x + 40, 14, 112)];
            const front = [tower(x - 112, 18, 82), tower(x + 116, 18, 82)];
            const slit = (px: number, up: number) => pad(px - 2.5, g - up, 5, 13, 2.5);
            const flag = (px: number, up: number, long: number) => `M${n(px)} ${n(g - up)}q${n(long * 0.3)} -5 ${n(long * 0.55)} 0t${n(long * 0.45)} -1l${n(-long * 0.22)} 6l${n(long * 0.2)} 6q${n(-long * 0.3)} 4 ${n(-long * 0.5)} 0t${n(-long * 0.48)} 1z`;
            out.push(
                { d: poly([x - 190, 300], [x - 138, g - 4], [x + 144, g - 4], [x + 196, 300]), ink: 44 },
                { d: back.map((one) => one.body).join('') + teeth(x - 22, g - 92, 62, 100, 7), ink: 46 },
                { d: back.map((one) => one.roof).join(''), ink: 62 },
                { d: rect(x - 34.8, g - 214, 1.8, 26) + rect(x + 39.2, g - 180, 1.8, 20), ink: 62 },
                { d: flag(x - 33, 213, 30) + flag(x + 41, 179, 24), ink: 'life', move: 'sway' },
                { d: teeth(x - 112, g - 52, 228, 70, 8) + front.map((one) => one.body).join('') + teeth(x - 32, g - 70, 64, 90, 8), ink: 58 },
                { d: front.map((one) => one.roof).join(''), ink: 76 },
                // The gate, with its two long banners.
                { d: `M${n(x - 14)} ${n(g + 8)}v-28a14 14 0 0 1 28 0v28z`, ink: 88 },
                { d: `M${n(x - 27)} ${n(g - 56)}h9v32l-4.5 -5l-4.5 5z` + `M${n(x + 18)} ${n(g - 56)}h9v32l-4.5 -5l-4.5 5z`, ink: 'life' },
                { d: slit(x - 34, 118) + slit(x - 34, 92) + slit(x + 40, 96) + slit(x - 112, 66) + slit(x + 116, 66) + slit(x - 2, 78) + slit(x + 14, 78), ink: 'lamp' }
            );
        }
        let village = '';
        let windows = '';
        for (const x of steps(r, w, 34, 86, between(r, 0, 30))) {
            const [y, b] = [at(x) + between(r, 12, 20), between(r, 9, 14)];
            village += rect(x - b, y - b, b * 2, b + 14) + poly([x - b * 1.3, y - b], [x, y - b * 2.2], [x + b * 1.3, y - b]);
            if (r() > 0.3) windows += pad(x - 2, y - b * 0.7, 4, 5, 1);
        }
        out.push({ d: hill(w, (x) => at(x) + 16), ink: 66 }, { d: village, ink: 74 }, { d: windows, ink: 'lamp' });
        // The camp in front of the walls.
        const near = land(r, 322, 9);
        let tents = '';
        let folds = '';
        let poles = '';
        let pennants = '';
        for (const x of steps(r, w, 96, 170, between(r, 14, 60))) {
            const [y, s] = [near(x) + 8, between(r, 26, 38)];
            tents += `M${n(x - s)} ${n(y)}Q${n(x - s * 0.25)} ${n(y - s * 0.5)} ${n(x)} ${n(y - s * 1.35)}Q${n(x + s * 0.25)} ${n(y - s * 0.5)} ${n(x + s)} ${n(y)}z`;
            folds += `M${n(x - s * 0.16)} ${n(y)}Q${n(x - s * 0.02)} ${n(y - s * 0.4)} ${n(x)} ${n(y - s * 0.95)}Q${n(x + s * 0.1)} ${n(y - s * 0.4)} ${n(x + s * 0.24)} ${n(y)}z`;
            poles += rect(x - 0.9, y - s * 1.35 - 16, 1.8, 18);
            pennants += poly([x + 1, y - s * 1.35 - 16], [x + 17, y - s * 1.35 - 11], [x + 1, y - s * 1.35 - 6]);
        }
        const spears = steps(r, w, 7, 26);
        out.push({ d: tents, ink: 'life', see: 0.8 }, { d: folds, ink: 96 }, { d: poles, ink: 90 }, { d: pennants, ink: 'lamp', see: 0.9, move: 'sway' }, { d: hill(w, near), ink: 88 });
        out.push({ d: hill(w, (x) => near(x) + 22) + spears.map((x) => reed(x, H, x + 6, near(x) - between(r, 4, 22), 3.4)).join(''), ink: 98 });
        return out;
    },

    farm(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: clouds(r, w, w / 150), ink: 'sun', see: 0.5, move: 'drift' }, { d: hill(w, land(r, 192, 20)), ink: 14 }];
        const wood = land(r, 212, 10);
        let trees = hill(w, wood);
        for (const x of steps(r, w, 11, 34)) trees += disc(x, wood(x) - 2, between(r, 7, 14));
        out.push({ d: trees, ink: 34 });
        const field = land(r, 236, 7);
        out.push({ d: hill(w, field), ink: 'life', see: 0.7 });
        // Furrows run to one point behind the hill.
        const far = w * between(r, 0.4, 0.6);
        let rows = '';
        for (let i = -14 - Math.round(w / 90); i < 15 + Math.round(w / 90); i++) rows += poly([far + i * 9, 246], [far + i * 9 + 3.4, 246], [far + i * 66 + 26, H], [far + i * 66, H]);
        out.push({ d: rows, ink: 62, see: 0.45 });
        for (const x of heroes(r, w)) {
            const [bx, y] = [x + 34, 262];
            const [wx, wy] = [x - 62, 158];
            const blades = Array.from({ length: 10 }, (_, i) => {
                const [a, b] = [(i / 10) * Math.PI * 2, (i / 10) * Math.PI * 2 + 0.34];
                return poly([wx + Math.cos(a) * 5, wy + Math.sin(a) * 5], [wx + Math.cos(a) * 25, wy + Math.sin(a) * 25], [wx + Math.cos(b) * 25, wy + Math.sin(b) * 25]);
            }).join('');
            out.push(
                // Two silos, the barn, the wind pump.
                { d: [0, 27].map((dx) => `M${n(bx + 62 + dx)} ${y}v${-72 + dx * 0.6}a12 12 0 0 1 24 0v${72 - dx * 0.6}z`).join(''), ink: 56 },
                { d: [0, 27].map((dx) => [20, 38].map((up) => rect(bx + 62 + dx, y - up, 24, 1.6)).join('')).join(''), ink: 78 },
                { d: poly([bx - 40, y], [bx - 40, y - 42], [bx - 28, y - 64], [bx + 4, y - 80], [bx + 36, y - 64], [bx + 48, y - 42], [bx + 48, y]), ink: 'lamp', see: 0.22 },
                { d: poly([bx - 40, y], [bx - 40, y - 42], [bx - 28, y - 64], [bx + 4, y - 80], [bx + 36, y - 64], [bx + 48, y - 42], [bx + 48, y]), ink: 72 },
                { d: poly([bx - 46, y - 40], [bx - 32, y - 67], [bx + 4, y - 86], [bx + 40, y - 67], [bx + 54, y - 40], [bx + 48, y - 40], [bx + 35, y - 62], [bx + 4, y - 78], [bx - 27, y - 62], [bx - 40, y - 40]), ink: 92 },
                { d: pad(bx - 5, y - 64, 18, 13, 2), ink: 'lamp' },
                { d: rect(bx - 16, y - 36, 40, 36), ink: 90 },
                { d: rect(bx - 13, y - 33, 16, 33) + rect(bx + 5, y - 33, 16, 33), ink: 'sun', see: 0.42 },
                { d: `M${n(wx - 13)} ${y}L${wx} ${wy}L${n(wx + 13)} ${y}M${n(wx - 9)} ${y - 32}L${n(wx + 6)} ${y - 58}M${n(wx + 9)} ${y - 32}L${n(wx - 6)} ${y - 58}M${n(wx - 9)} ${y - 32}h18`, ink: 78, line: 2 },
                { d: blades, ink: 84, move: 'turn' },
                { d: poly([wx + 2, wy - 2], [wx + 34, wy - 9], [wx + 40, wy], [wx + 34, wy + 9], [wx + 2, wy + 2]), ink: 84 },
                { d: hill(w, (px) => (Math.abs(px - x) < 190 ? 262 + ((px - x) / 190) ** 2 * 16 : H), 6), ink: 48, see: 0.35 }
            );
        }
        // Bales, and tall crops where you stand.
        let bales = '';
        let turns = '';
        for (const x of steps(r, w, 120, 250, between(r, 10, 80))) {
            const [y, s] = [between(r, 284, 298), between(r, 14, 19)];
            bales += pad(x - s * 0.1, y - s, s * 2, s * 2, s * 0.9) + disc(x, y, s);
            turns += ring(x, y, s * 0.72, s * 0.56) + ring(x, y, s * 0.36, s * 0.2);
        }
        out.push({ d: bales, ink: 'sun', see: 0.8 }, { d: turns, ink: 74, see: 0.7 });
        let stalks = '';
        let ears = '';
        for (const x of steps(r, w, 6, 13, -4)) {
            const [h, lean] = [between(r, 20, 42), between(r, -7, 9)];
            stalks += reed(x, H + 2, x + lean, H - h, 3.6, 3) + reed(x, H - h * 0.4, x + lean + 12, H - h * 0.62, 3, -4);
            for (const k of [0, 1, 2]) ears += disc(x + lean - 1.6, H - h - k * 4.4, 1.7, 2.9) + disc(x + lean + 1.8, H - h - 2.2 - k * 4.4, 1.7, 2.9);
        }
        out.push({ d: rect(0, 346, w, 14) + stalks, ink: 86 }, { d: ears, ink: 'sun', see: 0.9, move: 'sway' });
        return out;
    },

    route(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: clouds(r, w, w / 140), ink: 'sun', see: 0.35, move: 'drift' }];
        out.push({ d: peaks(r, w, 224, 104, 220).rock, ink: 16 }, { d: peaks(r, w, 236, 66, 160).rock, ink: 28 });
        // A bridge across the valley.
        let arches = rect(0, 190, w, 9);
        for (let x = between(r, -70, 0); x < w; x += 74) arches += `M${n(x)} 199h74v3a31 34 0 0 0 -31 34v${H - 236}h-12v${236 - H}a31 34 0 0 0 -31 -34z`;
        out.push({ d: arches, ink: 42 }, { d: Array.from({ length: Math.ceil(w / 24) }, (_, i) => rect(i * 24, 183, 1.6, 8)).join('') + rect(0, 183, w, 1.6), ink: 42 });
        const wood = land(r, 262, 16);
        let trees = hill(w, wood);
        for (const x of steps(r, w, 9, 24)) trees += pine(x, wood(x) + 5, between(r, 26, 50));
        out.push({ d: trees, ink: 62 });
        // The road, its lamps, and somebody on the way through the night.
        out.push({ d: rect(0, 290, w, 70), ink: 84 }, { d: rect(0, 284, w, 3) + steps(r, w, 30, 30, 8).map((x) => rect(x, 284, 3, 10)).join(''), ink: 'sun', see: 0.5 }, { d: rect(0, 294, w, 1.8), ink: 'sun', see: 0.55 });
        out.push({ d: Array.from({ length: Math.ceil(w / 62) }, (_, i) => rect(i * 62 + 12, 330, 34, 3.4)).join(''), ink: 'sun', see: 0.7 });
        const posts = steps(r, w, 168, 168, between(r, 20, 120));
        out.push({ d: posts.map((x) => `M${n(x)} 290V206q0 -12 14 -12h16`).join(''), ink: 78, line: 2.6 }, { d: posts.map((x) => pad(x + 24, 191, 20, 6, 3)).join(''), ink: 'lamp' });
        const truck = (x: number, y: number, s: number, flip: number) => {
            const box = (a: number, b: number, wide: number, high: number, round = 2) => pad(flip > 0 ? x + a * s : x - (a + wide) * s, y - (b + high) * s, wide * s, high * s, round);
            const dots = (list: readonly number[], size: number) => list.map((a) => disc(x + a * s * flip, y - 6 * s, size * s)).join('');
            const cab = poly(...place([[106, 9], [106, 55], [112, 60], [126, 60], [133, 36], [142, 32], [143, 9]], x, y, s, flip));
            return [
                { d: box(0, 13, 101, 50, 3), ink: 'sun', move: 'ride' },
                { d: box(0, 26, 101, 9, 0), ink: 'life', move: 'ride' },
                { d: cab, ink: 'life', move: 'ride' },
                { d: poly(...place([[116, 38], [116, 54], [124, 54], [129, 38]], x, y, s, flip)) + box(0, 8, 140, 6, 1) + dots([14, 28, 88, 112, 132], 7), ink: 100, move: 'ride' },
                { d: dots([14, 28, 88, 112, 132], 3), ink: 40, move: 'ride' },
                { d: box(140, 13, 5, 6, 2) + box(102, 58, 3, 3, 1), ink: 'lamp', move: 'ride' },
            ] as const satisfies readonly Shape[];
        };
        for (const x of heroes(r, w)) out.push(...truck(x - 74, 324, 1.05, 1));
        const near = land(r, 352, 5);
        let edge = hill(w, near);
        for (const x of steps(r, w, 9, 26)) edge += reed(x, near(x) + 6, x + between(r, -10, 10), near(x) - between(r, 4, 15), 4.4);
        out.push({ d: edge, ink: 97 });
        return out;
    },

    outpost(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: mist(r, w, 128, 12, Math.round(w / 180)), ink: 'sun', see: 0.22, move: 'drift' }];
        out.push({ d: peaks(r, w, 224, 74, 250).rock, ink: 16 }, { d: hill(w, land(r, 222, 14, 0.4)), ink: 26 });
        // Flat roofs of a town, tanks and aerials on them.
        let town = '';
        let holes = '';
        for (let x = between(r, -20, 0); x < w; ) {
            const [b, h] = [between(r, 34, 78), between(r, 28, 74)];
            const y = 250 - h;
            town += rect(x, y, b, h + 20) + rect(x - 2, y - 3, b + 4, 5);
            const kind = r();
            if (kind > 0.66) town += pad(x + b * 0.2, y - 15, 17, 13, 3) + rect(x + b * 0.2 + 2, y - 4, 2, 4) + rect(x + b * 0.2 + 13, y - 4, 2, 4);
            else if (kind > 0.36) town += rect(x + b * 0.6, y - 26, 1.8, 26) + `M${n(x + b * 0.6 - 8)} ${n(y - 33)}a10 10 0 0 0 15 11z`;
            for (let wx = x + 8; wx < x + b - 10; wx += 15) if (r() > 0.4) holes += pad(wx, y + 10, 6, 10, 1);
            x += b + (r() > 0.6 ? between(r, 6, 26) : 0);
        }
        out.push({ d: town, ink: 40 }, { d: holes, ink: 74, see: 0.7 });
        for (const [i, x] of heroes(r, w).entries()) {
            // The watch tower and its light; a machine in the air behind it.
            const [hx, hy, s] = [x - 118, 92 + (i % 2) * 26, 1];
            out.push(
                { d: soft(place([[34, 0], [30, 11], [12, 17], [-10, 15], [-22, 8], [-70, 10], [-78, 20], [-83, 20], [-80, 3], [-24, -3], [-8, -11], [20, -11]], hx, hy, s), 0.7) + rect(hx + 1, hy - 23, 3, 8) + pad(hx - 58, hy - 25, 122, 2.6, 1.3) + `M${n(hx - 12)} ${n(hy + 19)}h40v2.4h-40z` + rect(hx - 4, hy + 9, 2, 11) + rect(hx + 17, hy + 9, 2, 11), ink: 66, move: 'fly' },
                { d: poly(...place([[31, 1], [27, 9], [15, 13], [15, 1]], hx, hy, s)), ink: 'lamp', see: 0.8, move: 'fly' },
                { d: poly([x + 56, 156], [x - 40, 268], [x + 28, 268]), ink: 'lamp', see: 0.12, move: 'sway' }
            );
            const t = x + 74;
            out.push(
                { d: `M${n(t - 25)} 280L${n(t - 17)} 172M${n(t + 25)} 280L${n(t + 17)} 172M${n(t - 23)} 252L${n(t + 20)} 214M${n(t + 23)} 252L${n(t - 20)} 214M${n(t - 20)} 214h40M${n(t - 23)} 252h46`, ink: 72, line: 3 },
                { d: rect(t - 27, 160, 54, 14) + rect(t - 22, 138, 4, 24) + rect(t + 18, 138, 4, 24) + poly([t - 32, 140], [t - 22, 126], [t + 22, 126], [t + 32, 140]) + rect(t + 6, 108, 1.8, 20), ink: 80 },
                { d: disc(t - 20, 154, 5) + disc(t + 7, 107, 2.4), ink: 'lamp', move: 'blink' }
            );
        }
        // A wall with a gap, and crates under a cloth.
        const base = 300;
        let wall = '';
        let marks = '';
        for (let x = -10; x < w; x += 44) {
            const h = r() > 0.86 ? 16 : 46;
            wall += poly([x, base + 8], [x + 1, base - h], [x + 42, base - h], [x + 43, base + 8]);
            if (h > 20 && r() > 0.76) marks += [0, 11, 22].map((dx) => poly([x + 6 + dx, base - 12], [x + 12 + dx, base - 24], [x + 17 + dx, base - 24], [x + 11 + dx, base - 12])).join('');
        }
        out.push({ d: wall, ink: 62 }, { d: marks, ink: 'life', see: 0.9 });
        let crates = '';
        let slats = '';
        let cloth = '';
        for (const x of steps(r, w, 130, 250, between(r, 0, 70))) {
            const s = between(r, 22, 28);
            for (const [dx, dy] of [[0, 0], [1.08, 0], [0.5, 1.04]]) {
                crates += pad(x + dx * s, 326 - (dy + 1) * s, s, s, 2);
                slats += rect(x + dx * s + 3, 326 - (dy + 1) * s + s * 0.3, s - 6, 1.8) + rect(x + dx * s + 3, 326 - (dy + 1) * s + s * 0.62, s - 6, 1.8);
            }
            if (r() > 0.45) cloth += `M${n(x + s * 2.6)} 326L${n(x + s * 2.9)} 288Q${n(x + s * 3.9)} 276 ${n(x + s * 4.8)} 290L${n(x + s * 5.1)} 326z`;
        }
        out.push({ d: crates, ink: 82 }, { d: slats, ink: 56 }, { d: cloth, ink: 'life', see: 0.75 });
        // Sandbags, row on row.
        const near = land(r, 326, 5, 0.3);
        let bags = '';
        let seams = '';
        for (let row = 0; row < 3; row++) for (let x = -20 + (row % 2) * 13; x < w; x += 26) {
            const y = near(x) + row * 12;
            bags += pad(x, y, 25, 11.4, 5.4);
            seams += rect(x + 5, y + 5.2, 14, 1.2);
        }
        out.push({ d: hill(w, (x) => near(x) + 6), ink: 98 }, { d: bags, ink: 88 }, { d: seams, ink: 72, see: 0.7 });
        return out;
    },

    deadtown(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: mist(r, w, 110, 16, Math.round(w / 150)), ink: 14, see: 0.7, move: 'drift' }];
        let far = rect(0, 226, w, H);
        for (let x = -10; x < w; ) {
            const [b, h] = [between(r, 26, 54), between(r, 26, 92)];
            const cut = between(r, 4, 16);
            // Upper floors are gone here and there.
            far += poly([x, 230], [x, 226 - h], [x + b * 0.3, 226 - h + (r() > 0.5 ? cut : 0)], [x + b * 0.46, 226 - h + cut * 0.4], [x + b * 0.7, 226 - h + (r() > 0.6 ? cut * 1.5 : 0)], [x + b, 226 - h + cut * 0.6], [x + b, 230]);
            x += b + between(r, 0, 16);
        }
        out.push({ d: far, ink: 22 }, { d: mist(r, w, 206, 18, Math.round(w / 110)), ink: 8, see: 0.55, move: 'drift' });
        for (const x of heroes(r, w)) {
            const t = x + 96;
            out.push(
                { d: `M${n(t - 21)} 262L${n(t - 13)} 146M${n(t + 21)} 262L${n(t + 13)} 146M${n(t)} 262V146M${n(t - 18)} 222L${n(t + 15)} 184M${n(t + 18)} 222L${n(t - 15)} 184`, ink: 46, line: 2.6 },
                { d: pad(t - 27, 98, 54, 46, 5) + poly([t - 30, 100], [t, 78], [t + 30, 100]) + rect(t - 30, 142, 60, 4), ink: 46 },
                { d: `M${n(t - 27)} 116h54v9h-54z`, ink: 'life', see: 0.55 }
            );
        }
        // Houses nobody comes home to. In one of them a light goes on and off.
        let walls = '';
        let roofs = '';
        let dark = '';
        let boards = '';
        let lit = '';
        for (let x = between(r, -50, 0), i = 0; x < w; i++) {
            const [b, h] = [between(r, 76, 104), between(r, 44, 66)];
            const y = 284 - h;
            const lean = between(r, -4, 4);
            walls += poly([x, 300], [x + lean, y], [x + b + lean, y], [x + b, 300]) + rect(x + b * 0.72, y - 44, 11, 40);
            roofs += r() > 0.35 ? poly([x - 9 + lean, y + 3], [x + b * 0.5 + lean, y - 38], [x + b + 9 + lean, y + 3]) : poly([x - 9 + lean, y + 3], [x + b * 0.36 + lean, y - 28], [x + b * 0.44 + lean, y - 14], [x + b * 0.54 + lean, y - 21], [x + b * 0.6 + lean, y - 6], [x + b * 0.7 + lean, y - 23], [x + b + 9 + lean, y + 3]);
            for (const at of [0.16, 0.66]) {
                const wx = x + b * at + lean;
                if (i % 3 === 1 && at === 0.66) lit += rect(wx, y + 14, 15, 17);
                else dark += rect(wx, y + 14, 15, 17);
                if (r() > 0.4) boards += poly([wx - 4, y + 17], [wx + 18, y + 22], [wx + 18, y + 26], [wx - 4, y + 21]) + poly([wx - 3, y + 29], [wx + 19, y + 24], [wx + 19, y + 28], [wx - 3, y + 33]);
            }
            dark += poly([x + b * 0.42, 300], [x + b * 0.42, y + 20], [x + b * 0.57, y + 20], [x + b * 0.57, 300]);
            x += b + between(r, 14, 46);
        }
        out.push({ d: walls, ink: 56 }, { d: roofs, ink: 70 }, { d: dark, ink: 88 }, { d: lit, ink: 'lamp', move: 'blink' }, { d: boards, ink: 68 });
        const poles = steps(r, w, 128, 190, between(r, 10, 70)).map((x) => ({ x, top: between(r, 158, 176), lean: between(r, -9, 9) }));
        out.push(
            { d: poles.map(({ x, top, lean }) => poly([x - 3, 312], [x + lean - 2, top], [x + lean + 2, top], [x + 3, 312]) + poly([x + lean - 18, top + 1], [x + lean + 18, top - 1 + lean * 0.4], [x + lean + 18, top + 3 + lean * 0.4], [x + lean - 18, top + 5])).join(''), ink: 78 },
            { d: poles.slice(1).map(({ x, top, lean }, i) => [-16, 16].map((dx) => `M${n(poles[i].x + poles[i].lean + dx)} ${n(poles[i].top + 1)}Q${n((x + poles[i].x) / 2)} ${n(Math.max(top, poles[i].top) + between(r, 26, 54))} ${n(x + lean + dx)} ${n(top + 1)}`).join('')).join(''), ink: 78, line: 1.3 }
        );
        out.push({ d: rect(0, 298, w, 64), ink: 76 }, { d: mist(r, w, 290, 13, Math.round(w / 90)), ink: 20, see: 0.4, move: 'drift' });
        // They walk slowly.
        const walker = (x: number, y: number, s: number, f: number) => soft(place([[-0.1, 0.96], [0.04, 1.04], [0.14, 0.96], [0.1, 0.84], [0.15, 0.78], [0.44, 0.7], [0.45, 0.65], [0.15, 0.68], [0.13, 0.44], [0.24, 0.2], [0.24, 0], [0.13, 0], [0.12, 0.18], [0, 0.38], [-0.12, 0.18], [-0.26, 0.02], [-0.33, 0.07], [-0.2, 0.24], [-0.13, 0.46], [-0.2, 0.7], [-0.09, 0.82]], x, y, s, f), 0.7);
        let crowd = '';
        for (const x of steps(r, w, 46, 130, between(r, 10, 50))) crowd += walker(x, between(r, 316, 328), between(r, 44, 58), r() > 0.3 ? 1 : -1);
        out.push({ d: crowd, ink: 94, move: 'sway' });
        let fence = '';
        for (let x = -4; x < w; x += 17) if (r() > 0.16) {
            const [h, lean] = [between(r, 20, 34), between(r, -3, 3)];
            fence += poly([x, H], [x + lean, H - h], [x + 6 + lean, H - h - 6], [x + 12 + lean, H - h], [x + 12, H]);
        }
        out.push({ d: rect(0, 346, w, 4) + fence, ink: 100 });
        return out;
    },

    haunt(r: Random, w: number): Shape[] {
        const out: Shape[] = [{ d: stars(r, w, w / 16, 150), ink: 'sun', see: 0.5 }];
        const spots = heroes(r, w);
        const m = spots[Math.floor(spots.length / 2)];
        out.push({ d: disc(m + 26, 142, 150), ink: 'sun', see: 0.07 }, { d: disc(m + 26, 142, 112), ink: 'sun', see: 0.1 }, { d: disc(m + 26, 142, 82), ink: 'sun', see: 0.9 }, { d: disc(m + 2, 118, 13, 11) + disc(m + 58, 158, 17, 14) + disc(m + 44, 104, 7, 6) + disc(m + 8, 176, 9, 7), ink: 26, see: 0.22 });
        out.push({ d: mist(r, w, 120, 11, Math.round(w / 170)), ink: 24, see: 0.7, move: 'drift' }, { d: hill(w, land(r, 236, 26)), ink: 26 });
        const wood = land(r, 262, 12);
        let far = hill(w, wood);
        for (const x of steps(r, w, 12, 34)) far += bare(r, x, wood(x) + 4, between(r, 13, 22));
        out.push({ d: far, ink: 44 }, { d: mist(r, w, 258, 16, Math.round(w / 90)), ink: 'life', see: 0.28, move: 'drift' });
        for (const x of spots) {
            const g = 214;
            const slope = (dx: number) => (Math.abs(dx) < 74 ? g : g + (Math.abs(dx) - 74) ** 1.35 * 0.42);
            out.push(
                { d: Array.from({ length: 53 }, (_, i) => `${i ? 'L' : 'M'}${n(x - 208 + i * 8)} ${n(slope(i * 8 - 208) + (i % 3))}`).join('') + `V${H}H${n(x - 208)}z`, ink: 74 },
                // The house: crooked, three gables and a tower.
                { d: poly([x - 58, g + 4], [x - 54, g - 46], [x + 26, g - 48], [x + 30, g + 4]) + poly([x + 22, g + 4], [x + 26, g - 92], [x + 54, g - 90], [x + 54, g + 4]) + poly([x - 24, g - 44], [x - 22, g - 74], [x + 8, g - 75], [x + 8, g - 44]) + poly([x - 46, g - 60], [x - 45, g - 92], [x - 36, g - 92], [x - 35, g - 60]), ink: 86 },
                { d: `M${n(x - 66)} ${g - 42}Q${n(x - 44)} ${g - 52} ${n(x - 38)} ${g - 78}Q${n(x - 30)} ${g - 54} ${n(x + 30)} ${g - 46}z` + `M${n(x - 30)} ${g - 70}Q${n(x - 12)} ${g - 82} ${n(x - 7)} ${g - 112}Q${n(x)} ${g - 82} ${n(x + 16)} ${g - 71}z` + `M${n(x + 18)} ${g - 87}Q${n(x + 35)} ${g - 104} ${n(x + 42)} ${g - 152}Q${n(x + 46)} ${g - 104} ${n(x + 62)} ${g - 85}z`, ink: 98 },
                { d: pad(x + 34, g - 74, 11, 18, 5.5) + pad(x - 12, g - 64, 9, 13, 4.5), ink: 'lamp', move: 'blink' },
                { d: pad(x - 46, g - 32, 9, 16, 4.5) + pad(x - 28, g - 32, 9, 16, 4.5) + pad(x + 35, g - 40, 9, 15, 4.5) + `M${n(x - 4)} ${g + 3}v-24a8 8 0 0 1 16 0v24z`, ink: 'lamp', see: 0.75 }
            );
            out.push({ d: [[-86, 78], [-60, 62], [-104, 98], [92, 70], [116, 92]].map(([dx, y]) => bird(x + dx, y, between(r, 7, 12))).join(''), ink: 92, move: 'fly' });
        }
        const near = land(r, 320, 12);
        // Old stones lean in the grass.
        let slabs = '';
        for (const x of steps(r, w, 48, 120, between(r, 0, 50))) {
            const [b, h, lean, y] = [between(r, 8, 12), between(r, 20, 32), between(r, -5, 5), near(x) + 8];
            slabs += `M${n(x - b)} ${n(y)}L${n(x - b + lean)} ${n(y - h)}a${n(b)} ${n(b)} 0 0 1 ${n(b * 2)} 0L${n(x + b)} ${n(y)}z`;
        }
        out.push({ d: slabs, ink: 66 }, { d: hill(w, near), ink: 88 }, { d: mist(r, w, 316, 12, Math.round(w / 100)), ink: 'life', see: 0.22, move: 'drift' });
        let front = rect(0, 334, w, 3) + rect(0, 351, w, 3);
        for (let x = 4; x < w; x += 13) front += rect(x, 326, 2.6, 40) + poly([x - 1.6, 327], [x + 1.3, 317], [x + 4.2, 327]);
        for (const x of steps(r, w, 210, 380, between(r, -10, 50))) front += bare(r, x, H, between(r, 46, 60));
        out.push({ d: front, ink: 100 });
        return out;
    },

    avenue(r: Random, w: number): Shape[] {
        const spots = heroes(r, w);
        const m = spots[Math.floor(spots.length / 2)] + between(r, -50, 50);
        const out: Shape[] = [{ d: stars(r, w, w / 18, 130), ink: 'sun', see: 0.55 }, { d: disc(m, 118, 78), ink: 'sun', see: 0.12 }, { d: disc(m, 118, 58), ink: 'sun', see: 0.92 }, { d: mist(r, w, 124, 9, Math.round(w / 140)), ink: 12, see: 0.85, move: 'drift' }];
        for (const [low, high, wide, ink, lit] of [[118, 216, 30, 20, 0], [158, 238, 46, 40, 0.34]] as const) {
            let walls = rect(0, high, w, H);
            let lamps = '';
            for (let x = -10; x < w; ) {
                const [b, y] = [between(r, wide * 0.7, wide * 1.3), between(r, low, high)];
                walls += pad(x, y, b, H - y, 2);
                if (r() > 0.5) walls += rect(x + b * 0.3, y - 15, 1.8, 16) + rect(x + b * 0.3 + 5, y - 9, 1.8, 10);
                else if (r() > 0.5) walls += pad(x + b * 0.2, y - 11, b * 0.42, 14, 3);
                if (lit) for (let wy = y + 8; wy < 270; wy += 9) for (let wx = x + 6; wx < x + b - 8; wx += 9) if (r() < lit) lamps += rect(wx, wy, 5, 4);
                x += b + between(r, 0, 5);
            }
            out.push({ d: walls, ink }, { d: lamps, ink: 'lamp', see: 0.5 });
        }
        // The line above the street, and the last train of the day.
        const y = 236;
        out.push({ d: rect(0, y, w, 9) + steps(r, w, 104, 104, between(r, 0, 70)).map((x) => poly([x - 4, y + 9], [x + 28, y + 9], [x + 18, y + 24], [x + 17, H], [x + 7, H], [x + 6, y + 24])).join(''), ink: 62 });
        for (const x of spots) {
            const cars = [-142, -44, 54].map((dx) => x + dx);
            out.push(
                { d: cars.map((cx) => pad(cx, y - 26, 95, 25, 6)).join(''), ink: 'sun', move: 'ride' },
                { d: cars.map((cx) => rect(cx, y - 9, 95, 3)).join(''), ink: 'life', move: 'ride' },
                { d: cars.map((cx) => [8, 27, 56, 75].map((dx) => pad(cx + dx, y - 21, 13, 9, 2)).join('')).join(''), ink: 'lamp', move: 'ride' },
                { d: cars.map((cx) => pad(cx + 43, y - 21, 10, 19, 1.5)).join(''), ink: 50, move: 'ride' }
            );
        }
        // Houses with signs that say nothing in any language.
        let walls = '';
        let edges = '';
        let boards = '';
        const roofs: Point[] = [];
        const glow: Record<'life' | 'lamp' | 'sun', string> = { life: '', lamp: '', sun: '' };
        for (let x = between(r, -40, 0), i = 0; x < w; i++) {
            const [b, top] = [between(r, 62, 92), between(r, 264, 292)];
            walls += pad(x, top, b, H, 2);
            roofs.push([x + b * 0.45, top - 3]);
            edges += rect(x - 3, top - 3, b + 6, 5) + pad(x + b * 0.62, top - 17, 17, 14, 2);
            for (let wx = x + 28; wx < x + b - 12; wx += 17) if (r() > 0.35) glow.lamp += pad(wx, top + 16, 11, 14, 1.5);
            const [sx, sy, sh] = [x + 6, top - between(r, 24, 44), between(r, 68, 84)];
            boards += pad(sx, sy, 17, sh, 4);
            const tone = (['life', 'lamp', 'sun'] as const)[i % 3];
            glow[tone] += ring(sx + 8.5, sy + 12, 5.4, 3) + pad(sx + 4.5, sy + 23, 8, 3, 1.5) + pad(sx + 4.5, sy + 30, 8, 3, 1.5) + poly([sx + 4, sy + 47], [sx + 8.5, sy + 38], [sx + 13, sy + 47]) + pad(sx + 4.5, sy + 52, 3, 10, 1.5) + pad(sx + 9.5, sy + 52, 3, 10, 1.5);
            // A shade over the door, in stripes.
            for (let s = 0; s < 4; s++) glow[s % 2 ? 'sun' : 'life'] += `M${n(x + 26 + s * 9)} ${n(top + 40)}h9v9a4.5 4.5 0 0 1 -9 0z`;
            x += b + between(r, 0, 9);
        }
        out.push({ d: walls, ink: 82 }, { d: edges, ink: 92 }, { d: boards, ink: 98 }, { d: glow.lamp, ink: 'lamp' }, { d: glow.sun, ink: 'sun', see: 0.92 }, { d: glow.life, ink: 'life', move: 'blink' });
        const wires = [0, 9, 21].map((dy) => `M0 ${n(210 + dy)}Q${n(w * 0.25)} ${n(236 + dy)} ${n(w * 0.5)} ${n(214 + dy)}T${n(w)} ${n(206 + dy)}`).join('');
        out.push({ d: wires, ink: 90, line: 1.4 });
        // Somebody on a roof who has seen all of it.
        const cat: readonly Point[] = [[-9, 0], [-10, 9], [-6, 18], [-6, 24], [-8, 32], [-4, 28.6], [1, 28.6], [5, 32], [5, 23], [4, 17], [9, 8], [9, 0]];
        out.push({ d: spots.map((x) => roofs.reduce((a, b) => (Math.abs(b[0] - x + 40) < Math.abs(a[0] - x + 40) ? b : a))).map(([x, y]) => soft(place(cat, x, y, 0.95), 0.75) + reed(x + 7, y - 1, x + 21, y - 12, 4, 7)).join(''), ink: 100 });
        return out;
    },

    reef(r: Random, w: number): Shape[] {
        const out: Shape[] = [];
        // Light falls from above.
        const l = w * between(r, 0.4, 0.6);
        out.push({ d: rect(0, 0, w, 58), ink: 'sun', see: 0.14 }, { d: `M0 0H${w}V26${Array.from({ length: Math.ceil(w / 60) }, (_, i) => `q-15 ${i % 2 ? 9 : -9} -30 0t-30 0`).join('')}z`, ink: 'sun', see: 0.22 });
        out.push({ d: [-190, -96, -10, 74, 170].map((dx, i) => poly([l + dx * 0.4, 0], [l + dx * 0.4 + 26 + i * 4, 0], [l + dx * 1.5 + 74 + i * 9, 330], [l + dx * 1.5, 330])).join(''), ink: 'sun', see: 0.1, move: 'sway' });
        const wall = (base: number, high: number) => {
            const at = land(r, base, high, 0.7);
            let d = hill(w, at);
            for (const x of steps(r, w, 24, 64)) d += disc(x, at(x), between(r, 9, 24), between(r, 12, 34));
            return d;
        };
        out.push({ d: wall(232, 44), ink: 22 }, { d: wall(268, 30), ink: 38 });
        const fish = (x: number, y: number, s: number, f: number) => `M${n(x + s * f)} ${n(y)}Q${n(x + s * 0.3 * f)} ${n(y - s * 0.62)} ${n(x - s * 0.6 * f)} ${n(y - s * 0.06)}L${n(x - s * 1.08 * f)} ${n(y - s * 0.4)}Q${n(x - s * 0.9 * f)} ${n(y)} ${n(x - s * 1.08 * f)} ${n(y + s * 0.4)}L${n(x - s * 0.6 * f)} ${n(y + s * 0.06)}Q${n(x + s * 0.3 * f)} ${n(y + s * 0.62)} ${n(x + s * f)} ${n(y)}z`;
        const school = (x: number, y: number, count: number, s: number, f: number) => Array.from({ length: count }, (_, i) => fish(x - Math.floor(i / 2) * s * 2.4 * f + between(r, -s, s), y + (i % 3) * s * 1.7 - s + between(r, -s * 0.5, s * 0.5), s * between(r, 0.8, 1.15), f)).join('');
        for (const [i, x] of heroes(r, w).entries()) {
            // A ship that sank long ago, on its side in the sand.
            const [sx, y] = [x + 34, 292];
            if (i % 2 === 0)
                out.push(
                    { d: `M${n(sx - 118)} ${y - 74}Q${n(sx - 74)} ${y - 44} ${n(sx + 20)} ${y - 50}L${n(sx + 92)} ${y - 86}L${n(sx + 104)} ${y - 62}Q${n(sx + 100)} ${y + 8} ${n(sx + 40)} ${y + 20}H${n(sx - 62)}Q${n(sx - 100)} ${y - 14} ${n(sx - 118)} ${y - 74}z` + poly([sx - 34, y - 46], [sx - 14, y - 150], [sx - 9, y - 149], [sx - 22, y - 46]) + poly([sx + 40, y - 50], [sx + 54, y - 104], [sx + 58, y - 98], [sx + 62, y - 106], [sx + 52, y - 50]), ink: 58 },
                    { d: `M${n(sx - 10)} ${y - 144}Q${n(sx + 18)} ${y - 112} ${n(sx + 34)} ${y - 70}L${n(sx + 18)} ${y - 80}L${n(sx + 10)} ${y - 64}L${n(sx - 4)} ${y - 78}L${n(sx - 19)} ${y - 66}z`, ink: 48 },
                    { d: [-68, -36, -4, 28].map((dx) => `M${n(sx + dx)} ${y - 32}q10 -6 20 -1q2 18 -3 34h-11q-7 -16 -6 -33z`).join(''), ink: 84 },
                    { d: disc(sx + 74, y - 44, 8), ink: 'lamp', see: 0.9, move: 'blink' }
                );
            out.push({ d: school(x - 56, between(r, 96, 116), 8, 8, 1), ink: 'lamp', see: 0.92, move: 'fly' }, { d: school(x + 130, between(r, 138, 156), 6, 6, -1), ink: 70, move: 'fly' });
            // Something large passes by.
            if (i % 2 === 0) out.push({ d: soft(place([[-62, 1], [-78, 12], [-74, -2], [-80, -14], [-60, -5], [-24, -11], [16, -12], [44, -5], [50, 2], [38, 10], [12, 14], [2, 27], [-8, 13], [-34, 8]], x - 128, 176, 0.92), 0.8), ink: 44, move: 'fly' });
        }
        const bed = land(r, 318, 9);
        out.push({ d: hill(w, bed), ink: 74 });
        const fan = (x: number, y: number, s: number, a = -Math.PI / 2, wide = s * 0.36): string => {
            const [ex, ey] = [x + Math.cos(a) * s, y + Math.sin(a) * s];
            const [nx, ny] = [Math.sin(a) * wide * 0.5, -Math.cos(a) * wide * 0.5];
            const d = poly([x + nx, y + ny], [ex + nx * 0.8, ey + ny * 0.8], [ex - nx * 0.8, ey - ny * 0.8], [x - nx, y - ny]) + disc(ex, ey, wide * 0.42);
            return s < 9 ? d : d + fan(ex, ey, s * 0.74, a - between(r, 0.3, 0.6), wide * 0.74) + fan(ex, ey, s * 0.74, a + between(r, 0.3, 0.6), wide * 0.74);
        };
        const kinds: Record<'life' | 'lamp' | 'dark', string> = { life: '', lamp: '', dark: '' };
        let kelp = '';
        let groove = '';
        steps(r, w, 40, 84, between(r, 0, 30)).forEach((x, i) => {
            const y = bed(x) + 10;
            if (i % 4 === 0) kinds.life += fan(x, y, between(r, 17, 24));
            else if (i % 4 === 1) for (const dx of [-15, 0, 13]) kinds.lamp += pad(x + dx, y - between(r, 24, 46), 10, 56, 5);
            else if (i % 4 === 2) {
                const s = between(r, 19, 27);
                kinds.life += `M${n(x - s)} ${n(y)}a${n(s)} ${n(s * 0.86)} 0 0 1 ${n(s * 2)} 0z`;
                for (const k of [0.36, 0.64]) groove += `M${n(x - s * k)} ${n(y)}a${n(s * k)} ${n(s * 0.86 * k)} 0 0 1 ${n(s * k * 2)} 0`;
            } else for (const dx of [-10, 0, 11]) kelp += reed(x + dx, y + 4, x + dx + between(r, -16, 16), y - between(r, 70, 136), 9, between(r, -18, 18));
        });
        out.push({ d: kelp, ink: 82, move: 'sway' }, { d: kinds.life, ink: 'life' }, { d: groove, ink: 74, line: 2.4 }, { d: kinds.lamp, ink: 'lamp', see: 0.85 });
        out.push({ d: Array.from({ length: Math.round(w / 34) }, () => ring(r() * w, between(r, 60, 300), between(r, 2, 5.5), 1.2)).join(''), ink: 'sun', see: 0.55, move: 'rise' });
        const near = land(r, 344, 8);
        let front = hill(w, near);
        for (const x of steps(r, w, 70, 170, between(r, 0, 40))) for (const dx of [-14, -5, 5, 15]) front += reed(x + dx, H, x + dx * 2.1, near(x) - between(r, 20, 62), 8, dx * 0.8);
        out.push({ d: front, ink: 94 });
        return out;
    },

    tinker(r: Random, w: number): Shape[] {
        const out: Shape[] = [{ d: heaps(r, w, w / 230, 84, 150, 34), ink: 'sun', see: 0.6, move: 'drift' }];
        // Squared paper to build on.
        let lines = '';
        for (let x = 20; x < w; x += 40) lines += rect(x, 0, 1, 296);
        for (let y = 16; y < 296; y += 40) lines += rect(0, y, w, 1);
        out.push({ d: lines, ink: 30, see: 0.35 });
        const gear = (x: number, y: number, s: number, count: number) => Array.from({ length: count }, (_, i) => {
            const a = (i / count) * Math.PI * 2;
            const on = (at: number, far: number): Point => [x + Math.cos(at) * far, y + Math.sin(at) * far];
            return poly(on(a - 0.16, s * 0.9), on(a - 0.1, s * 1.18), on(a + 0.1, s * 1.18), on(a + 0.16, s * 0.9));
        }).join('') + ring(x, y, s, s * 0.42);
        let wood = '';
        for (const x of steps(r, w, 120, 230, between(r, -20, 40))) {
            const [b, h] = [between(r, 34, 60), between(r, 60, 120)];
            wood += `M${n(x)} 296V${n(296 - h)}H${n(x + b)}V296M${n(x)} 296L${n(x + b)} ${n(296 - h)}M${n(x)} ${n(296 - h / 2)}H${n(x + b)}`;
        }
        out.push({ d: wood, ink: 34, line: 4 });
        for (const [i, x] of heroes(r, w).entries()) {
            const f = i % 2 ? -1 : 1;
            const at = (dx: number) => x + dx * f;
            // Wheels that turn each other, a hammer on a rope, a slide with a ball, crates that will fall, and a crate that flies.
            const [bx, by] = [at(-142), 132];
            out.push(
                { d: gear(at(20), 214, 38, 12), ink: 54, move: 'turn' },
                { d: gear(at(78), 178, 21, 8), ink: 'life', move: 'turn' },
                { d: rect(at(20) - 3, 214, 6, 84) + rect(at(78) - 2.5, 178, 5, 120), ink: 66 },
                { d: `M${n(bx)} ${by - 34}V${by + 20}M${n(bx - 20)} ${by - 30}L${n(bx)} ${by + 20}M${n(bx + 20)} ${by - 30}L${n(bx)} ${by + 20}`, ink: 74, line: 1.4, move: 'bob' },
                { d: disc(bx - 20, by - 50, 15, 18), ink: 'lamp', move: 'bob' },
                { d: disc(bx + 20, by - 50, 15, 18), ink: 'sun', move: 'bob' },
                { d: disc(bx, by - 62, 17, 21), ink: 'life', move: 'bob' },
                { d: pad(bx - 15, by + 20, 30, 28, 3), ink: 68, move: 'bob' },
                { d: rect(bx - 10, by + 29, 20, 2.4) + rect(bx - 10, by + 37, 20, 2.4), ink: 44, move: 'bob' },
                { d: poly([at(-108), 214], [at(-108), 206], [at(-16), 276], [at(20), 286], [at(20), 296], [at(-20), 296]) + rect(at(-106) - 3, 206, 6, 92) + rect(at(-60) - 3, 246, 6, 52), ink: 82 },
                { d: disc(at(-78), 215, 13), ink: 'lamp' },
                { d: ring(at(-78), 215, 8.5, 5.6), ink: 82, see: 0.75 }
            );
            const crates = [[0, 0, 0], [34, 0, 0.0], [15, 31, 0.05], [19, 62, -0.09], [12, 93, 0.13]] as const;
            const box = (dx: number, up: number, turn: number, s: number) => {
                const [cx, cy] = [at(118 + dx), 281 - up];
                const spin = (px: number, py: number): Point => [cx + px * Math.cos(turn) - py * Math.sin(turn), cy + px * Math.sin(turn) + py * Math.cos(turn)];
                return { body: poly(spin(-s, -s), spin(s, -s), spin(s, s), spin(-s, s)), mark: poly(spin(-s * 0.68, -s * 0.68), spin(s * 0.68, -s * 0.68), spin(s * 0.68, -s * 0.44), spin(-s * 0.68, -s * 0.44)) + poly(spin(-s * 0.68, s * 0.44), spin(s * 0.68, s * 0.44), spin(s * 0.68, s * 0.68), spin(-s * 0.68, s * 0.68)) };
            };
            const all = crates.map(([dx, up, turn]) => box(dx, up, turn, 15));
            out.push({ d: all.filter((_, k) => k % 2 === 0).map((one) => one.body).join(''), ink: 'life' }, { d: all.filter((_, k) => k % 2).map((one) => one.body).join(''), ink: 'sun' }, { d: all.map((one) => one.mark).join(''), ink: 78, see: 0.7 });
        }
        out.push({ d: rect(0, 296, w, 64), ink: 84 }, { d: Array.from({ length: Math.ceil(w / 40) }, (_, i) => poly([i * 40, 296], [i * 40 + 20, 296], [i * 40 + 8, 305], [i * 40 - 12, 305])).join(''), ink: 'lamp', see: 0.85 });
        // Dominoes on the edge of the table.
        let stones = '';
        let dots = '';
        steps(r, w, 17, 17, 6).forEach((x, i) => {
            const lean = Math.max(0, 9 - (i % 24)) * 1.5;
            stones += poly([x, 350], [x + lean, 322 + lean * 0.4], [x + lean + 7, 322 + lean * 0.4 + lean * 0.24], [x + 7, 350]);
            if (i % 2) dots += disc(x + lean * 0.62 + 3.4, 331 + lean * 0.4, 1.5) + disc(x + lean * 0.3 + 3.5, 341 + lean * 0.12, 1.5);
        });
        out.push({ d: stones, ink: 'sun', see: 0.92 }, { d: dots, ink: 100 }, { d: rect(0, 349, w, 12), ink: 98 });
        return out;
    },

    harbour(r: Random, w: number): Shape[] {
        const out: Shape[] = [...sun(r, w), { d: heaps(r, w, w / 280, 118, 170, 30), ink: 'sun', see: 0.35, move: 'drift' }, { d: hill(w, land(r, 204, 13)), ink: 16 }, { d: birds(r, w, 4, 70, 110, 8), ink: 54, move: 'fly' }];
        out.push({ d: rect(0, 214, w, 146), ink: 32 }, { d: rect(0, 252, w, 108), ink: 42, see: 0.6 }, { d: ripples(r, w, 220, 316, 26), ink: 'sun', see: 0.4, move: 'sway' });
        for (const [i, x] of heroes(r, w).entries()) {
            const f = i % 2 ? -1 : 1;
            const [t, y] = [x - 96 * f, 236];
            // The light on its rock.
            out.push(
                { d: poly([t, 118], [t + 230 * f, 78], [t + 230 * f, 142]), ink: 'lamp', see: 0.16, move: 'blink' },
                { d: soft([[t - 52, y + 12], [t - 36, y - 6], [t - 14, y - 12], [t + 18, y - 12], [t + 40, y - 3], [t + 56, y + 12], [t, y + 16]], 0.8), ink: 66 },
                { d: poly([t - 14, y - 8], [t - 9, 130], [t + 9, 130], [t + 14, y - 8]), ink: 'sun', see: 0.95 },
                { d: [0.16, 0.5, 0.84].map((k) => { const [a, b] = [y - 8 - (y - 138) * k, y - 8 - (y - 138) * (k + 0.17)]; const wide = (h: number) => 9 + (5 * (h - 130)) / (y - 138); return poly([t - wide(a), a], [t - wide(b), b], [t + wide(b), b], [t + wide(a), a]); }).join(''), ink: 'life' },
                { d: rect(t - 14, 126, 28, 4) + rect(t - 7, 108, 2, 18) + rect(t + 5, 108, 2, 18) + `M${n(t - 11)} 109a11 11 0 0 1 22 0z` + rect(t - 0.9, 89, 1.8, 10), ink: 84 },
                { d: pad(t - 5, 111, 10, 14, 3), ink: 'lamp', move: 'blink' }
            );
            // A freighter with its load comes in.
            const [s, sy] = [x + 20 * f, 262];
            const load: Record<'life' | 'lamp' | 'dark' | 'pale', string> = { life: '', lamp: '', dark: '', pale: '' };
            for (let c = 0; c < 7; c++) for (let row = 0; row < 1 + Math.floor(between(r, 1, 3.6)); row++) load[(['life', 'dark', 'lamp', 'pale'] as const)[Math.floor(r() * 4)]] += rect(f > 0 ? s - 6 + c * 17.5 : s + 6 - 17 - c * 17.5, sy - 34 - row * 10.6, 16.6, 9.8);
            out.push(
                { d: load.dark, ink: 58, move: 'bob' }, { d: load.pale, ink: 'sun', see: 0.8, move: 'bob' }, { d: load.life, ink: 'life', move: 'bob' }, { d: load.lamp, ink: 'lamp', see: 0.85, move: 'bob' },
                { d: poly(...place([[-46, 24], [-46, 62], [-40, 62], [-40, 70], [-20, 70], [-20, 62], [-13, 62], [-13, 24]], s, sy, 1, f)) + poly(...place([[-54, 24], [122, 24], [142, 33], [130, 0], [-46, 0]], s, sy, 1, f)), ink: 78, move: 'bob' },
                { d: [-41, -33, -25].map((dx) => rect(s + dx * f - 2.5, sy - 57, 5, 4.6)).join(''), ink: 'lamp', move: 'bob' },
                { d: poly(...place([[-46, 6], [132, 6], [130, 0], [-46, 0]], s, sy, 1, f)), ink: 'life', move: 'bob' },
                { d: pad(Math.min(s - 62 * f, s + 142 * f), sy - 1, 204, 3, 1.5), ink: 'sun', see: 0.6 }
            );
        }
        // The quay: rows of boxes, each in its place.
        let quay = rect(0, 332, w, 28);
        const rows: Record<'life' | 'dark' | 'pale', string> = { life: '', dark: '', pale: '' };
        let ribs = '';
        for (const x of steps(r, w, 96, 220, between(r, -20, 40))) {
            const count = 1 + Math.floor(r() * 3);
            for (let row = 0; row < count; row++) {
                const [a, y] = [x + (row % 2) * 6, 332 - (row + 1) * 18];
                rows[(['life', 'dark', 'pale'] as const)[Math.floor(r() * 3)]] += rect(a, y, 62, 17);
                ribs += [8, 17, 26, 35, 44, 53].map((dx) => rect(a + dx, y + 3, 1.6, 11)).join('');
            }
        }
        for (const x of steps(r, w, 44, 44, 14)) quay += pad(x, 325, 7, 10, 2);
        out.push({ d: rows.dark, ink: 72 }, { d: rows.pale, ink: 'lamp', see: 0.72 }, { d: rows.life, ink: 'life', see: 0.92 }, { d: ribs, ink: 92, see: 0.55 }, { d: quay, ink: 92 }, { d: rect(0, 338, w, 2.4), ink: 'lamp', see: 0.55 });
        return out;
    },
} satisfies Record<string, (r: Random, w: number) => Shape[]>;
