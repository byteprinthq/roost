import { w } from './key';
/** Mixes whole palettes. Used by the designer and by scripts/manifest.mjs, so both always agree. */
export const colors = {
    background: [w('Page'), w('Surfaces')],
    surface: [w('Tiles and boxes'), w('Surfaces')],
    raised: [w('Fields and menus'), w('Surfaces')],
    menu: [w('Side menu'), w('Surfaces')],
    line: [w('Edges and lines'), w('Surfaces')],
    text: [w('Text'), w('Text')],
    quiet: [w('Quiet text'), w('Text')],
    primary: [w('Main buttons'), w('Highlights')],
    mark: [w('Links and marks'), w('Highlights')],
    frame: [w('Frame around what you are on'), w('Highlights')],
    running: [w('Running, start'), w('States')],
    waiting: [w('Starting, warnings'), w('States')],
    danger: [w('Danger, stop, delete'), w('States')],
    chart1: [w('First line'), w('Graphs')],
    chart2: [w('Second line'), w('Graphs')],
    console: [w('Background'), w('Console')],
    consoleText: [w('Text'), w('Console')],
} as const satisfies Record<string, readonly [label: string, group: string]>;
export type ColorName = keyof typeof colors;
export type Scheme = 'dark' | 'light';
export type Palette = Record<ColorName, string>;
export const names = Object.keys(colors) as ColorName[];
/** Text must be readable on these. */
export const under = ['background', 'surface', 'raised', 'menu'] as const;

const byte = (value: number) => Math.round(Math.min(1, Math.max(0, value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)) * 255);
/** A colour by lightness, strength and hue. It gives up strength when a screen cannot show it. */
export function oklch(l: number, c: number, h: number): string {
    for (let strength = c; ; strength = Math.max(0, strength - 0.004)) {
        const [a, b] = [Math.cos((h * Math.PI) / 180) * strength, Math.sin((h * Math.PI) / 180) * strength];
        const [x, y, z] = [(l + 0.3963377774 * a + 0.2158037573 * b) ** 3, (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, (l - 0.0894841775 * a - 1.291485548 * b) ** 3];
        const rgb = [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
        if (strength === 0 || rgb.every((one) => one > -0.001 && one < 1.001)) return `#${rgb.map((one) => byte(one).toString(16).padStart(2, '0')).join('')}`;
    }
}
function luminance(hex: string): number {
    const full = hex.length < 6 ? [...hex.slice(1, 4)].map((one) => one + one).join('') : hex.slice(1, 7);
    const [r, g, b] = [0, 2, 4].map((at) => {
        const value = Number.parseInt(full.slice(at, at + 2), 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
}

/** Black or white on a colour, by the same rule as src/theme.css: how light the colour is to the eye. */
export function textOn(hex: string): string {
    const [r, g, b] = [1, 3, 5].map((at) => {
        const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const light = 0.2104542553 * Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) + 0.793617785 * Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) - 0.0040720468 * Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return light > 0.64 ? '#161616' : '#ffffff';
}

/** Hues from 0 to 360: of the surfaces, the buttons and marks, and the frame. `tint` is how much colour surfaces have, 0 to 10. */
export interface Recipe {
    readonly base: number;
    readonly tint: number;
    readonly main: number;
    readonly frame: number;
    /** How much darker the dark look is than usual, -6 to 6. */
    readonly deep?: number;
    /** How strong the colour of buttons and marks is, in percent. */
    readonly power?: number;
    /** How bright the buttons are in the dark and the light look, 0 to 100. */
    readonly shine?: readonly [dark: number, light: number];
}
export function mix({ base, tint, main, frame, deep = 0, power = 100, shine = [79, 77] }: Recipe): Record<Scheme, Palette> {
    const c = tint / 100;
    const lower = deep / 100;
    const strong = power / 100;
    const make = (dark: boolean): Palette => {
        const [page, box, field, menu] = dark
            ? [oklch(0.238 - lower, c * 0.85, base), oklch(0.292 - lower, c, base), oklch(0.352 - lower, c * 1.1, base), oklch(0.212 - lower, c * 0.8, base)]
            : [oklch(0.928, c * 0.42, base), oklch(0.984, c * 0.14, base), oklch(0.894, c * 0.55, base), oklch(0.958, c * 0.3, base)];
        /** Moves a colour away from the surfaces until it can be read on all of them. */
        const readable = (l: number, strength: number, hue: number, need = 4.5, on = [page, box, field, menu]) => {
            for (let now = l; ; now += dark ? 0.01 : -0.01) {
                const color = oklch(now, strength, hue);
                if (now >= 0.98 || now <= 0.05 || on.every((one) => contrast(color, one) >= need)) return color;
            }
        };
        const screen = oklch(dark ? 0.185 - lower / 2 : 0.262, c * 0.8, base);
        return {
            background: page,
            surface: box,
            raised: field,
            menu,
            line: dark ? oklch(0.425 - lower, c * 1.15, base) : oklch(0.812, c * 0.7, base),
            text: readable(dark ? 0.945 : 0.27, c * (dark ? 0.35 : 1), base, 7),
            quiet: readable(dark ? 0.76 : 0.47, c * (dark ? 0.85 : 1), base, 4.6),
            primary: oklch(shine[dark ? 0 : 1] / 100, (dark ? 0.118 : 0.128) * strong, main),
            mark: readable(dark ? 0.8 : 0.5, 0.112 * strong, main),
            frame: readable(dark ? 0.83 : 0.56, 0.115, frame, 3),
            running: readable(dark ? 0.78 : 0.48, 0.125, 155),
            waiting: readable(dark ? 0.83 : 0.49, 0.12, 88),
            danger: readable(dark ? 0.72 : 0.5, dark ? 0.135 : 0.17, 20),
            chart1: readable(dark ? 0.8 : 0.52, 0.112 * strong, main, 3),
            chart2: readable(dark ? 0.8 : 0.52, 0.112, frame, 3),
            console: screen,
            consoleText: oklch(0.915, c * 0.3, base),
        };
    };
    return { dark: make(true), light: make(false) };
}

export const presets: readonly { readonly id: string; readonly name: string; readonly recipe: Recipe }[] = [
    { id: 'dusk', name: 'Dusk', recipe: { base: 283, tint: 4.2, main: 62, frame: 176 } },
    { id: 'fjord', name: 'Fjord', recipe: { base: 246, tint: 3.8, main: 222, frame: 72 } },
    { id: 'canopy', name: 'Canopy', recipe: { base: 168, tint: 3, main: 138, frame: 78 } },
    { id: 'lagoon', name: 'Lagoon', recipe: { base: 218, tint: 4.2, main: 188, frame: 32 } },
    { id: 'campfire', name: 'Campfire', recipe: { base: 38, tint: 2.4, main: 50, frame: 96 } },
    { id: 'berry', name: 'Berry', recipe: { base: 334, tint: 3.6, main: 356, frame: 84 } },
    { id: 'aurora', name: 'Aurora', recipe: { base: 262, tint: 4, main: 164, frame: 316 } },
    { id: 'stone', name: 'Stone', recipe: { base: 75, tint: 0.9, main: 78, frame: 220 } },
];

/** The colours of the worlds: sky, ground in front, sun, what grows, and lamps. */
export const inks = { sky: w('Sky'), near: w('Ground'), sun: w('Sun'), life: w('Plants and life'), lamp: w('Lamps') } as const;
export type InkName = keyof typeof inks;
export const worldColors: Readonly<Record<string, readonly [string, string, string, string, string]>> = {
    blocks: ['#7fb0d2', '#1e3a3c', '#ffe3a0', '#7dbb6a', '#ffd07a'],
    fjord: ['#6f86b8', '#141f38', '#fbe9d2', '#7fc4b4', '#ffc06b'],
    wastes: ['#d99b6c', '#3a1f28', '#ffe0a8', '#b8a05a', '#ffd98a'],
    city: ['#5f5492', '#17162f', '#ffb38a', '#f5827a', '#ffd98a'],
    jungle: ['#8abb9f', '#0f2c2c', '#fff0b8', '#74b866', '#f59a62'],
    orbit: ['#23264a', '#4d5079', '#ffe6bd', '#6fa8d8', '#ffc06b'],
    cavern: ['#443867', '#151329', '#d8f0ff', '#6fd0c8', '#ffb86b'],
    works: ['#c49c8a', '#2b2530', '#ffe2b0', '#e0784f', '#ffd07a'],
    signal: ['#2a4060', '#101b2d', '#fff0cc', '#5cc4b0', '#ffbf66'],
    circuit: ['#8cb8d8', '#262b40', '#fff2d6', '#6fae72', '#f5806a'],
    isle: ['#8fcfd6', '#103a44', '#fff0c0', '#5cb893', '#ff9d66'],
    meadow: ['#9fd6ea', '#2c4a4e', '#fff4cf', '#7fc56c', '#ff9f80'],
    skyland: ['#93b8ee', '#343159', '#fff6e2', '#79c790', '#ffcf73'],
    keep: ['#c3b7cf', '#2b2440', '#fff0d2', '#c2524f', '#ffc768'],
    farm: ['#f0bd84', '#40302b', '#fff0c2', '#9fae52', '#ffd073'],
    route: ['#ee9d86', '#241f3d', '#ffe9c4', '#e2574f', '#ffd98a'],
    outpost: ['#d8bd96', '#2c2c30', '#fff2d0', '#d0673f', '#ffd98a'],
    deadtown: ['#93a08a', '#151c1d', '#eef0cf', '#a65a42', '#ffb547'],
    haunt: ['#585a86', '#0f0e1c', '#ece7cf', '#8f9fc4', '#ffb450'],
    avenue: ['#54407f', '#131029', '#ffe1ea', '#ff7a9e', '#8fe3f2'],
    reef: ['#3f9fb4', '#08293f', '#e6fbf2', '#ee7f72', '#ffcb74'],
    tinker: ['#a9cbe4', '#343d63', '#fff8e4', '#ef7a5c', '#ffcf5a'],
    harbour: ['#a5bfcf', '#1b2e44', '#fff3da', '#d96b55', '#ffcb78'],
};
