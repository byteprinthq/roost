import { kinds } from '../board/blocks';
import { goodTarget, type Set } from '../rules';
import { saysNow } from '../said';
import type { Gone, Part } from './bridge';
import { t } from '../lang';

/** Marks the panel puts on its parts for how they differ: a red button, a small one. */
const variants = ['color', 'variant', 'tone', 'size', 'type', 'shape'];
/** Classes that say how something behaves, not what it is. */
const helpers = /^roost-(?:press|enter|within|sorting|lifted|carried|scroll|title|one|name|tiles|picked)$/;
const words = (text: string) => text.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').toLowerCase();
const big = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const named: Record<string, string> = {
    'roost-side': t('Menu'), 'roost-rail': t('Menu'), 'roost-item': t('Menu entry'), 'roost-fold': t('Menu group'), 'roost-tab': t('Tab of the game'), 'roost-back-to': t('Way back'), 'roost-person': t('You, in the menu'), 'roost-home': t('Logo'), 'roost-key': t('Key'), 'roost-box': t('Tile'), 'roost-plate': t('Plate'), 'roost-signin': 'Sign-in page', 'roost-frame': t('Whole panel'), 'roost-logo': t('Logo'), 'roost-world': t('World'), 'roost-back': t('Background'),
    'roost-alert': t('Alert'), 'roost-fact': t('Number'), 'roost-stat': t('Tile'), 'roost-stat-name': t('Name'), 'roost-stat-value': t('Number'), 'roost-tile': t('Server'), 'roost-strip': t('Server'), 'roost-line-of': t('Server'), 'roost-row-link': t('Name'), 'roost-pick': t('Server'), 'roost-folder': t('Folder'), 'roost-scene': t('Picture'), 'roost-picture': t('Picture'),
    'roost-stage': t('Large server'), 'roost-head': t('Top of the server'), 'roost-power': t('Buttons'), 'roost-signin-title': t('Title'), 'roost-signin-words': t('Words'), 'roost-signin-form': t('Form'), 'roost-signin-picture': t('Picture'), 'roost-console': t('Console'), 'roost-poster': t('Poster'), 'roost-table': t('Table of servers'), 'roost-words': t('Text'), 'roost-clock': t('Clock'), 'roost-divider': t('Line'), 'roost-text': t('Text'),
};
const tags: Record<string, string> = {
    a: t('Link'), button: t('Button'), h1: t('Title'), h2: t('Title'), h3: t('Small title'), p: t('Text'), span: t('Words'), svg: t('Icon'), img: t('Picture'), input: t('Field'), textarea: t('Field'), label: t('Label'), table: t('Table'), tr: t('Row'), td: t('Cell'), th: t('Head of a column'), ul: t('List'), ol: t('List'), li: t('Entry of a list'), nav: t('Links'), main: t('Page'), header: t('Top'), footer: t('Bottom'), aside: t('Side'), section: t('Section'), article: t('Section'), form: t('Form'), time: t('Time'), code: t('Code'), hr: t('Line'),
};
/** Pieces everybody sees, whatever they look like. Any other one has to show something of its own. */
const plain = new Set(['a', 'button', 'svg', 'img', 'input', 'textarea', 'table', 'tr', 'td', 'th', 'hr', 'time', 'code', 'main', 'h1', 'h2', 'h3', 'label']);
/** Only there to hold others in place. */
const holders = /^roost-(?:cell|board|around|inside|folder|worlds|lines|split.*|within|space)$/;
const quote = (value: string) => `'${value}'`;
/** The last one says it best: "roost-item roost-person". */
const classOf = (el: Element) => [...el.classList].reverse().find((one) => /^(?:roost|byp)-[a-z-]+$/.test(one) && !helpers.test(one) && !holders.test(one));
/** What an element is, by a name that stays the same: the panel's mark, a class of ours, or an id somebody wrote. */
function hook(el: Element): string | null {
    const { ui, part, entry, id } = (el as HTMLElement).dataset;
    if (ui) return `[data-ui=${quote(ui)}]${part ? `[data-part=${quote(part)}]` : ''}`;
    const own = classOf(el);
    if (own) return `.${own}${entry && /^[\w./-]+$/.test(entry) ? `[data-entry=${quote(entry)}]` : id && /^[\w-]+$/.test(id) ? `[data-id=${quote(id)}]` : ''}`;
    return /^[a-z][a-z-]{2,}$/.test(el.id) ? `#${el.id}` : null;
}
const variant = (el: Element) =>
    variants.map((name) => [name, el.getAttribute(`data-${name}`)] as const).filter(([, value]) => value && /^[\w-]{1,40}$/.test(value)).map(([name, value]) => `[data-${name}=${quote(value!)}]`).join('');
const tag = (el: Element) => (/^[a-z][a-z0-9-]*$/.test(el.localName) ? el.localName : '');

const find = (root: ParentNode, target: string): number => {
    try {
        return goodTarget(target) ? root.querySelectorAll(target).length : 0;
    } catch {
        return 0;
    }
};

/** Blocks and the page between them keep their names, whatever stands beside them. */
const anchor = (el: Element) => (el.matches('.roost-inside') ? '.roost-inside' : el.matches('.roost-cell[data-id]') ? `[data-id=${quote((el as HTMLElement).dataset.id!)}]` : null);

/** The way that leads to this element only, from the nearest part with a name: that lasts when a page changes around it. */
function path(el: Element, root: ParentNode): string | null {
    let target = '';
    let short: string | null = null;
    for (let node: Element | null = el; node && node !== root && node !== document.body && node !== document.documentElement; node = node.parentElement) {
        const own = anchor(node) ?? hook(node);
        let step = own ?? tag(node);
        if (!step) return null;
        const beside = [...(node.parentElement?.children ?? [])];
        if (beside.filter((one) => one.matches(step)).length > 1) {
            const twins = beside.filter((one) => one.localName === node.localName);
            step = tag(node) + (own ?? '');
            if (twins.filter((one) => one.matches(step)).length > 1) step += `:nth-of-type(${twins.indexOf(node) + 1})`;
        }
        target = target ? `${step} > ${target}` : step;
        if (find(root, target) !== 1) continue;
        if (own) return target;
        short ??= target;
    }
    return short;
}

/** The block of a page an element fills, if it is all there is in it. */
function blockOf(el: Element): HTMLElement | null {
    const cell = el.closest<HTMLElement>('.roost-cell[data-id]');
    if (!cell) return null;
    for (let node = el; node !== cell; node = node.parentElement!) if ([...node.parentElement!.children].some((one) => one !== node && one.getBoundingClientRect().height > 0)) return null;
    return cell;
}

export function nameOf(el: Element): string {
    const { ui, part } = (el as HTMLElement).dataset;
    const kind = blockOf(el)?.dataset.kind;
    if (kind && Object.hasOwn(kinds, kind) && el.localName !== 'svg') return t(kinds[kind as keyof typeof kinds].name);
    if (ui) return t(big(words(ui))) + (part && part !== 'root' ? `, ${t(big(words(part)))}` : '');
    const own = classOf(el);
    if (own) return named[own] ?? big(words(own.replace(/^(?:roost|byp)-/, '')));
    return tags[el.localName] ?? t('Box');
}

/** Whether somebody can see this element itself, or call it by a name. Everything else only holds others. */
function seen(el: Element): boolean {
    const { ui, part } = (el as HTMLElement).dataset;
    // The link around a whole server and the table in its box are no parts beside them.
    if (el.matches('.roost-tile > a, .roost-table table')) return false;
    // The inner boxes of a button or a card have marks too, but nobody sees them.
    if ((ui && !['content', 'inner', 'wrapper', 'body', 'container'].includes(part ?? '')) || classOf(el) || plain.has(el.localName)) return true;
    if ([...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())) return true;
    const css = getComputedStyle(el);
    const line = [t('Top'), t('Right'), t('Bottom'), t('Left')].some((side) => Number.parseFloat(css[`border${side}Width` as 'borderTopWidth']) > 0 && hex(css[`border${side}Color` as 'borderTopColor']) !== 'transparent');
    return line || hex(css.backgroundColor) !== 'transparent' || css.backgroundImage !== 'none' || css.boxShadow !== 'none';
}

/** Any colour as six digits, or "transparent". */
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function hex(color: string): string {
    if (!pen) return '#000000';
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = '#000';
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    return a < 8 ? 'transparent' : `#${[r, g, b].map((one) => one.toString(16).padStart(2, '0')).join('')}`;
}

function now(el: Element): Set {
    const css = getComputedStyle(el);
    const icon = el.localName === 'svg' ? el : el.querySelector('svg');
    const px = (value: string) => Math.round((Number.parseFloat(value) || 0) * 100) / 100;
    const box = el.getBoundingClientRect();
    return {
        color: hex(css.color), background: hex(css.backgroundColor), borderColor: hex(css.borderTopColor), opacity: Math.round(Number(css.opacity) * 100),
        fontSize: px(css.fontSize), fontWeight: Number(css.fontWeight) || 400, lineHeight: Math.round((px(css.lineHeight) / px(css.fontSize) || 1.5) * 100) / 100, letterSpacing: px(css.letterSpacing),
        align: css.textAlign === 'center' ? 'center' : ['end', 'right'].includes(css.textAlign) ? 'end' : 'start', slant: css.fontStyle === 'italic' ? 'italic' : 'normal',
        corners: px(css.borderTopLeftRadius), borderWidth: px(css.borderTopWidth), paddingX: px(css.paddingInlineStart), paddingY: px(css.paddingTop), marginTop: px(css.marginTop), marginBottom: px(css.marginBottom), marginX: px(css.marginInlineStart),
        gap: px(css.columnGap), width: Math.round(box.width), height: Math.round(box.height), share: Math.min(100, Math.round((box.width / (el.parentElement?.clientWidth || box.width || 1)) * 100)), scale: 100, turn: 0, moveX: 0, moveY: 0, order: 0, layer: 0,
        direction: css.flexDirection, blur: 0, case: css.textTransform, outlineWidth: 0, outlineGap: 0, pictureSize: 100, enterTime: 260, enterWait: 0, moveTime: 130, columns: css.display === 'grid' ? Math.min(8, css.gridTemplateColumns.split(' ').length) : 1, fontWidth: Math.round(Number.parseFloat(css.fontStretch) || 100),
        ...(icon ? { iconSize: Math.round(icon.getBoundingClientRect().width), iconColor: hex(getComputedStyle(icon).color), iconLine: px(getComputedStyle(icon).strokeWidth) || 2 } : {}),
    };
}

/** What goes when somebody removes this part: a block with its place, an entry of a menu, or the element with the boxes that only hold it. */
function goneOf(el: Element, root: Element): Gone | null {
    const key = (el as HTMLElement).dataset.key;
    if (key) return { entry: key };
    const cell = blockOf(el);
    if (cell && cell.dataset.kind !== 'page') return { board: cell.closest<HTMLElement>('[data-board]')!.dataset.board!, block: cell.dataset.id! };
    let node = el;
    for (;;) {
        const up: Element | null = node.parentElement;
        // A tile with nothing left in it would stay behind as an empty one. The places of a page stay.
        if (!up || up === root || up === document.body || up.matches('main, section, nav, header, aside, form, table, tr, [data-field], .roost-cell')) break;
        if ([...up.childNodes].some((one) => one !== node && (one instanceof Element ? one.getBoundingClientRect().height > 0 : one.textContent?.trim()))) break;
        node = up;
    }
    const target = path(node, root) ?? path(el, root);
    return target ? { target } : null;
}

const lucide = (svg: Element) => (svg as SVGElement).dataset.icon ?? [...svg.classList].find((one) => /^lucide-[a-z0-9-]+$/.test(one))?.slice(7) ?? null;

function describe(el: Element, root: Element): Part | null {
    const own = hook(el);
    const kind = nameOf(el);
    const general = own?.replace(/\[data-(?:entry|id)='[^']*'\]/, '') ?? null;
    let around = el.parentElement;
    while (around && around !== root && !hook(around)) around = around.parentElement;
    const near = !own && around && around !== root ? `${hook(around)!.replace(/\[data-(?:entry|id)='[^']*'\]/, '')} ${tag(el)}` : null;
    const list = [
        { target: path(el, root), label: t('Only this one') },
        { target: own !== general ? own : null, label: t('This one on every page') },
        { target: general && variant(el) ? general + variant(el) : null, label: t('Every one like it: {{kind}}', { kind }) },
        { target: general, label: t('Every one: {{kind}}', { kind }) },
        { target: near, label: t('Every one in {{around}}: {{kind}}', { kind, around: around ? nameOf(around) : '' }) },
    ];
    const targets = list.flatMap(({ target, label }) => (target ? [{ target, label, count: find(root, target) }] : [])).filter((one, at, all) => one.count > 0 && !all.slice(0, at).some((other) => other.target === one.target));
    if (!targets.length) return null;
    // A server is called by its name, not by the first word on it.
    const title = el.matches(servers) ? el.querySelector(':scope > a[aria-label], h2, .roost-row-link') : el.matches('section, article') ? el.querySelector('h2, h3') : null;
    const says = title?.getAttribute('aria-label') ?? saysNow(title ?? el);
    const icons = el.localName === 'svg' ? [el] : [...el.querySelectorAll('svg.lucide, svg[data-icon]')];
    const names = ['A', 'BUTTON', 'H1', 'H2', 'H3', 'LABEL', 'P', 'SPAN'].includes(el.tagName) || el.matches(`.roost-alert, .roost-fact, ${servers}`) || title !== null;
    return {
        name: `${nameOf(el)}${names && says && says.length < 28 ? ` “${says}”` : ''}`,
        targets,
        now: now(el),
        everywhere: el.closest('#roost-menu, .roost-frame > header, .roost-frame > nav, .roost-alert') !== null || el.getAttribute('data-entry') !== null,
        // Own words are for a part with a few, not for a whole tile full of them.
        says: isUnit(el) || el.localName === 'svg' || (el.childElementCount > 0 && !['A', 'BUTTON', 'H1', 'H2', 'H3', 'P', 'LABEL', 'LI', 'TH', 'TD'].includes(el.tagName)) ? null : says,
        icon: icons.length === 1 ? (lucide(icons[0]) ?? '') : null,
        entry: (el as HTMLElement).dataset.key ?? null,
        gone: goneOf(el, root),
        stays: el.matches('main, .roost') || el.querySelector('main') !== null,
    };
}

const servers = '.roost-tile, .roost-strip, .roost-line-of, .roost-stage';
/** Things that are one thing to whoever looks at them, with all that is in them. */
const units = ".roost-alert, .roost-tile, .roost-strip, .roost-line-of, [data-ui='alert'][data-part='root'], [data-ui='progress-bar'][data-part='root']";
const isUnit = (el: Element) => el.matches(units);
/** What somebody means when they press here: the whole alert, the button around its words, or what lies there. */
export function meantAt(from: Element): Element {
    const start = from.closest('svg') ?? from;
    const near = start.closest('button, a, [role="button"], [role="tab"], [role="switch"], input, textarea') ?? null;
    const unit = start.closest(units);
    // A link over a whole server is the server.
    if (unit && (!near || !unit.contains(near) || near.matches('.roost-tile > a, .roost-row-link'))) return unit;
    if (near) return near;
    let el: Element = start;
    while (!seen(el) && el.parentElement && el.parentElement !== document.body) el = el.parentElement;
    return el;
}
/** What lies under the mouse. The link over a whole line of the list does not hide what it lies on. */
export function under(event: MouseEvent): Element | null {
    const el = event.target instanceof Element ? event.target : null;
    if (!el?.matches('.roost-row-link')) return el;
    const { left, right, top, bottom } = el.getBoundingClientRect();
    if (event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom) return el;
    const line = el.closest(units);
    return document.elementsFromPoint(event.clientX, event.clientY).find((one) => one !== el && line?.contains(one)) ?? el;
}

/** The part somebody means, and everything around it, from the inside to the outside. A second press on the same one goes inside. */
export function partsAt(from: Element, root: Element, chosen: Element | null): { parts: Part[]; at: number } {
    // Lines of a drawing are no parts of their own.
    const start = from.closest('svg') ?? from;
    const meant = meantAt(from);
    const parts: Part[] = [];
    let at = 0;
    for (let el: Element | null = start; el && el !== root && el !== document.body && parts.length < 8; el = el.parentElement) {
        if (el !== meant && !seen(el)) continue;
        const part = describe(el, root);
        if (!part) continue;
        if (el === meant) at = parts.length;
        parts.push(part);
    }
    return { parts, at: chosen === meant ? 0 : at };
}
