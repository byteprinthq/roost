import specs from '../php/details.json';
import { drawing, iconName } from './drawn';
import { placed } from './placed';
import { fonts, stack } from './type';
import { w } from './key';

/** One thing that can be changed about a part of the panel. php/details.json is the list for this file and for php/Content.php. */
export interface Detail {
    readonly group: string;
    readonly label: string;
    readonly kind: 'color' | 'number' | 'choice' | 'toggle' | 'picture' | 'icon';
    readonly min?: number;
    readonly max?: number;
    readonly step?: number;
    readonly unit?: string;
    readonly options?: Readonly<Record<string, string>>;
}
export const details = specs as unknown as Readonly<Record<string, Detail>>;

export const wheres = { all: w('Every one'), computer: w('Computer'), phone: w('Phone') };
export const states = { normal: w('As it is'), hover: w('Under the mouse'), press: w('Pressed'), open: w('Open or chosen') };
export const schemes = { both: w('Both'), dark: w('Dark'), light: w('Light') };
/** Colours by their name in the design: they follow when the owner changes the palette. */
export const inks = {
    foreground: w('Text'), 'muted-foreground': w('Quiet text'), background: w('Page'), card: w('Surface'), popover: w('Raised'), border: w('Line'),
    primary: w('Main'), accent: w('Mark'), success: w('Running'), warning: w('Waiting'), destructive: w('Danger'), transparent: w('None'),
};

export type Set = Readonly<Record<string, string | number | boolean>>;
/** What the owner changed about the parts a selector finds. Never CSS: only details of the list, with values that are checked. */
export interface Rule {
    readonly target: string;
    readonly name: string;
    readonly where: keyof typeof wheres;
    readonly state: keyof typeof states;
    readonly scheme: keyof typeof schemes;
    /** "server/files", or null for every page. */
    readonly page: string | null;
    readonly off: boolean;
    readonly set: Set;
}
export const LIMIT = 300;

const PART = String.raw`(?:[a-z][a-z0-9-]{0,40})?(?:#[\w-]{1,60}|\.[\w-]{1,60}|\[(?:data-[a-z-]{1,30}|role|type|name)='[\w .\/:-]{0,80}'\]|:nth-of-type\(\d{1,3}\))*`;
const TARGET = new RegExp(`^(?=[a-z#.[])${PART}(?:(?: > | )(?=[a-z#.[])${PART}){0,24}$`);
export const goodTarget = (value: unknown): value is string => typeof value === 'string' && value.length <= 400 && TARGET.test(value);
export const goodPage = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9_-]{1,40}(?:\/[a-z0-9_-]{1,40}){0,5}$/.test(value);

export function goodValue(name: string, value: unknown): boolean {
    if (!Object.hasOwn(details, name)) return false;
    const { kind, min = 0, max = 0, options = {} } = details[name];
    if (kind === 'number') return typeof value === 'number' && value >= min && value <= max;
    if (kind === 'toggle') return value === true;
    if (typeof value !== 'string') return false;
    if (kind === 'choice') return Object.hasOwn(options, value);
    if (kind === 'icon') return iconName(value);
    if (kind === 'picture') return /^(?:shot:\d\d|none)$/.test(value);
    return Object.hasOwn(inks, value) || /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value);
}

/** Rules from the panel, a file or a draft. What is not a rule is left out. */
export function readRules(value: unknown): Rule[] {
    if (!Array.isArray(value)) return [];
    return value.slice(0, LIMIT).flatMap((raw: unknown) => {
        const { target, name, where, state, scheme, page, off, set } = (raw ?? {}) as Partial<Record<keyof Rule, unknown>>;
        const of = <T extends object>(list: T, one: unknown): one is keyof T => typeof one === 'string' && Object.hasOwn(list, one);
        if (!goodTarget(target) || !of(wheres, where) || !of(states, state) || !of(schemes, scheme)) return [];
        if (page !== null && page !== undefined && !goodPage(page)) return [];
        const good = Object.entries((set ?? {}) as Set).filter(([key, one]) => goodValue(key, one));
        return good.length ? [{ target, name: typeof name === 'string' ? name.slice(0, 80) : '', where, state, scheme, page: page ?? null, off: off === true, set: Object.fromEntries(good) }] : [];
    });
}

const place = ({ target, where, state, scheme, page }: Omit<Rule, 'set' | 'name' | 'off'>) => [placed(target), where, state, scheme, page ?? ''].join('|');
export const same = (a: Omit<Rule, 'set' | 'name' | 'off'>, b: Omit<Rule, 'set' | 'name' | 'off'>) => place(a) === place(b);

const ink = (value: unknown) => (String(value).startsWith('#') || value === 'transparent' ? String(value) : `var(--${String(value)})`);
const shadows: Record<string, string> = {
    none: 'none',
    edge: '0 4px 0 var(--border)',
    small: '0 1px 3px rgb(0 0 0 / 0.28)',
    soft: '0 6px 18px rgb(0 0 0 / 0.22)',
    deep: '0 18px 44px rgb(0 0 0 / 0.42)',
    huge: '0 36px 90px rgb(0 0 0 / 0.55)',
    ring: '0 0 0 3px var(--ring)',
};
const written: Record<string, string> = { text: 'var(--font-sans)', head: 'var(--head, var(--font-sans))', num: 'var(--num, var(--font-sans))', mono: 'var(--font-mono, ui-monospace, monospace)' };
const fontOf = (id: string) => written[id] ?? (fonts[id] ? stack(id) : 'inherit');
/** The sides that lose their border when it only stands at some. */
const bare: Record<string, string[]> = { all: [], top: ['bottom', 'inline'], bottom: ['top', 'inline'], start: ['block', 'inline-end'], end: ['block', 'inline-start'], across: ['inline'], beside: ['block'] };
const spots: Record<string, string> = { tl: 'left top', tc: 'center top', tr: 'right top', ml: 'left center', mc: 'center', mr: 'right center', bl: 'left bottom', bc: 'center bottom', br: 'right bottom' };
/** Never longer than nothing for somebody who turned movement off. */
const time = (ms: unknown) => `min(${Number(ms)}ms, var(--roost-move, 130ms) * 1000)`;

/** Two halves of one CSS value: the half that is not set here comes from how the part normally is. */
const pair = (set: Set, normal: Set, x: string, y: string) => (x in set || y in set ? `translate:calc(${Number(set[x] ?? normal[x] ?? 0)}px * var(--roost-way, 1)) ${Number(set[y] ?? normal[y] ?? 0)}px` : '');

const moved = (set: Set) => 'moveX' in set || 'moveY' in set;

function own(set: Set, normal: Set): string[] {
    const px = (name: string, ...css: string[]) => (name in set ? css.map((one) => `${one}:${Number(set[name])}px`) : []);
    const plain = (name: string, css: string) => (name in set ? [`${css}:${String(set[name])}`] : []);
    const color = (name: string, css: string) => (name in set ? [`${css}:${ink(set[name])}`] : []);
    return [
        ...color('color', 'color'),
        ...color('background', 'background-color'),
        ...color('borderColor', 'border-color'),
        ...('opacity' in set ? [`opacity:${Number(set.opacity) / 100}`] : []),
        ...px('fontSize', 'font-size'),
        ...plain('fontWeight', 'font-weight'),
        ...plain('lineHeight', 'line-height'),
        ...('fontWidth' in set ? [`font-stretch:${Number(set.fontWidth)}%`] : []),
        ...px('letterSpacing', 'letter-spacing'),
        ...('font' in set ? [`font-family:${fontOf(String(set.font))}`] : []),
        ...plain('align', 'text-align'),
        ...plain('slant', 'font-style'),
        ...plain('line', 'text-decoration-line'),
        ...plain('case', 'text-transform'),
        ...px('corners', 'border-radius'),
        ...px('borderWidth', 'border-width'),
        ...('borderWidth' in set && !('borderStyle' in set) ? ['border-style:solid'] : plain('borderStyle', 'border-style')),
        ...(bare[String(set.borderSides)] ?? []).map((side) => `border-${side}-width:0`),
        ...('shadow' in set ? [`box-shadow:${shadows[String(set.shadow)]}`] : []),
        ...('blur' in set ? [`backdrop-filter:blur(${Number(set.blur)}px)`] : []),
        ...px('paddingX', 'padding-inline'),
        ...px('paddingY', 'padding-block'),
        ...px('marginTop', 'margin-top'),
        ...px('marginBottom', 'margin-bottom'),
        ...px('marginX', 'margin-inline'),
        ...px('gap', 'gap'),
        ...('width' in set ? [`width:${Number(set.width)}px`, 'max-width:100%', 'flex-shrink:0', 'flex-grow:0', 'flex-basis:auto'] : []),
        ...('share' in set ? [`width:${Number(set.share)}%`, 'max-width:none'] : []),
        ...px('height', 'height', 'min-height'),
        ...('scale' in set ? [`scale:${Number(set.scale) / 100}`] : []),
        pair(set, normal, 'moveX', 'moveY'),
        ...('turn' in set ? [`rotate:${Number(set.turn)}deg`] : []),
        ...plain('order', 'order'),
        // What was moved lies over what it was moved to.
        ...('layer' in set ? plain('layer', 'z-index') : moved(set) && !('layer' in normal) ? ['z-index:1'] : []),
        ...plain('direction', 'flex-direction'),
        ...('columns' in set ? ['display:grid', `grid-template-columns:repeat(${Number(set.columns)},minmax(0,1fr))`] : []),
        ...('picture' in set ? [`background-image:${set.picture === 'none' ? 'none' : `var(--roost-shot-${String(set.picture).slice(5)})`}`, ...('pictureSpot' in set ? [] : [`background-position:${spots[String(normal.pictureSpot)] ?? 'center'}`])] : []),
        ...('pictureSpot' in set ? [`background-position:${spots[String(set.pictureSpot)]}`] : []),
        ...('picture' in set || 'pictureFit' in set ? [`background-size:${String(set.pictureFit ?? normal.pictureFit ?? 'cover')}`, `background-repeat:${(set.pictureFit ?? normal.pictureFit) === 'auto' ? 'repeat' : 'no-repeat'}`] : []),
        ...('pictureSize' in set ? [`background-size:${Number(set.pictureSize)}%`] : []),
        ...('enter' in set ? [set.enter === 'none' ? 'animation:none' : `animation:roost-in-${String(set.enter)} ${time(set.enterTime ?? 260)} cubic-bezier(0.2,0.7,0.3,1) ${Number(set.enterWait ?? 0)}ms backwards`] : []),
        ...('hidden' in set ? ['display:none'] : []),
    ].filter(Boolean);
}
/** A second line around a part. It makes way for the frame that shows where the keyboard is. */
const outline = (set: Set): string[] => [
    ...('outlineWidth' in set ? [`outline:${Number(set.outlineWidth)}px solid ${ink(set.outlineColor ?? 'ring')}`] : []),
    ...('outlineGap' in set ? [`outline-offset:${Number(set.outlineGap)}px`] : []),
];
const icon = (set: Set): string[] => [
    ...('icon' in set ? drawing(String(set.icon), set.iconLine) : []),
    ...('iconSize' in set ? [`width:${Number(set.iconSize)}px`, `height:${Number(set.iconSize)}px`] : []),
    ...('iconColor' in set ? [`color:${ink(set.iconColor)}`] : []),
    ...('iconLine' in set ? [`stroke-width:${Number(set.iconLine)}`] : []),
    ...('iconHidden' in set ? ['display:none'] : []),
];

const after: Record<Rule['state'], string> = {
    normal: '',
    hover: ':hover',
    press: ':active',
    open: ":is([data-status='active'],[aria-current]:not([aria-current='false']),[aria-selected='true'],[aria-pressed='true'],[aria-checked='true'],[aria-expanded='true'],[data-active],[data-checked])",
};
const glides = ['color', 'background-color', 'border-color', 'opacity', 'box-shadow', 'scale', 'translate', 'rotate'];
const list = (css: string[]) => css.map((one) => `${one} !important`).join(';');

/** The rules as CSS, one text for each. What counts more stands later: states, then one kind of screen, then one page. */
export function cssOf(rules: readonly Rule[]): string[] {
    const weight = (rule: Rule) => Object.keys(states).indexOf(rule.state) + (rule.scheme === 'both' ? 0 : 4) + (rule.where === 'all' ? 0 : 8) + (rule.page ? 16 : 0);
    return rules
        .filter((rule) => !rule.off)
        .sort((a, b) => weight(a) - weight(b))
        .flatMap((rule) => {
            const normal = rules.find((one) => one !== rule && !one.off && same(one, { ...rule, state: 'normal' }))?.set ?? {};
            const root = `:root${rule.scheme === 'both' ? '' : `.${rule.scheme}`}${rule.page ? `[data-roost-page='${rule.page}']` : ''}`;
            const target = placed(rule.target);
            const at = `${root} ${target}${after[rule.state]}`;
            const [box, inside, around] = [list(own(rule.set, normal)), list(icon(rule.set)), list(outline(rule.set))];
            const svg = target.endsWith('svg') ? '' : ' svg';
            const css = [
                // What changes under the mouse glides there and back.
                rule.state !== 'normal' && `${root} ${target}{${list([`transition:${glides.map((one) => `${one} ${'moveTime' in rule.set ? time(rule.set.moveTime) : 'var(--roost-move)'} ease-out`).join()}`])}}`,
                box && `${at}{${box}}`,
                // A layer needs a place to count from. What has one already keeps it: this is the lowest layer of the page.
                ('layer' in rule.set || moved(rule.set)) && `@layer base{${root} ${target}{position:relative}}`,
                around && `${at}:not(:focus-visible){${around}}`,
                inside && `${at}${svg}{${inside}}`,
                // Another icon lies over the one that is there; its own lines go.
                'icon' in rule.set && inside.includes('url(') && `${at}${svg}>*{display:none !important}`,
            ].filter(Boolean) as string[];
            return rule.where === 'all' ? css : css.map((one) => `@media (${rule.where === 'phone' ? 'width < 64rem' : 'width >= 64rem'}){${one}}`);
        });
}

let sheet: CSSStyleSheet | null = null;
/** Puts the rules on this page. Each stands alone, so one a browser does not know leaves the others in place. */
export function showRules(rules: readonly Rule[]): void {
    if (!sheet && !rules.length) return;
    if (!sheet) {
        sheet = new CSSStyleSheet();
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }
    sheet.replaceSync('');
    for (const css of cssOf(rules)) {
        try {
            sheet.insertRule(css, sheet.cssRules.length);
        } catch {
            // Not a rule for this browser.
        }
    }
}

/** The name of a page for rules: "/server/8dab20f5/files" is "server/files", numbers do not count. */
export function pageOf(pathname: string): string {
    const parts = pathname.toLowerCase().split('/').filter(Boolean);
    if (parts[0] === 'server') parts.splice(1, 1);
    const name = parts
        .slice(0, 6)
        .map((part) => (/^\d+$/.test(part) ? 'one' : part.replace(/[^a-z0-9_-]/g, '-').slice(0, 40)))
        .join('/');
    return name || 'home';
}
export function markPage(pathname: string): void {
    document.documentElement.dataset.roostPage = pageOf(pathname);
}
