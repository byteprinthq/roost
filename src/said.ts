import { goodPage, goodTarget, pageOf } from './rules';

/** Own words for a part of the panel. They are written as text; nobody can bring HTML with them. */
export interface Said {
    readonly target: string;
    readonly name: string;
    /** "server/files", or null for every page. */
    readonly page: string | null;
    readonly text: string;
}
export const WORDS = { most: 200, long: 300 } as const;

export function readWords(value: unknown): Said[] {
    if (!Array.isArray(value)) return [];
    return value.slice(0, WORDS.most).flatMap((raw: unknown) => {
        const { target, name, page, text } = (raw ?? {}) as Partial<Record<keyof Said, unknown>>;
        if (!goodTarget(target) || !(page === null || page === undefined || goodPage(page)) || !(text === null || typeof text === 'string')) return [];
        return [{ target, name: typeof name === 'string' ? name.slice(0, 80) : '', page: page ?? null, text: (text ?? '').slice(0, WORDS.long) }];
    });
}

/** The pieces of text a part shows: the ones beside its first words, not those of other parts inside it. */
export function textsOf(el: Element): Text[] {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, (node) => (node.parentElement?.closest('svg, script, style, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    let first: Text | null = null;
    // A piece this file emptied still counts as the words of its part.
    while (!first && walk.nextNode()) if ((walk.currentNode as Text).data.trim() || written.has(walk.currentNode as Text)) first = walk.currentNode as Text;
    return first ? [...first.parentNode!.childNodes].filter((node): node is Text => node.nodeType === Node.TEXT_NODE) : [];
}
const isField = (el: Element): el is HTMLInputElement => el.localName === 'input' || el.localName === 'textarea';
/** What a part says, as the panel wrote it or as it stands there now. */
export function saysNow(el: Element): string | null {
    if (isField(el)) return el.placeholder || null;
    const text = textsOf(el).map((node) => node.data).join('').replace(/\s+/g, ' ').trim();
    return text || null;
}

/** What stood in a piece of text, and what stands there instead. */
const written = new Map<Text, { was: string; now: string }>();
const fields = new Map<HTMLInputElement, { was: string; now: string }>();
let words: readonly Said[] = [];
let watch: MutationObserver | null = null;
let next = 0;

function write(): void {
    next = 0;
    const page = pageOf(location.pathname);
    const shown = document.documentElement.dataset.roostPage ?? page;
    const texts = new Set<Text>();
    const inputs = new Set<HTMLInputElement>();
    // One for a single page counts more than one for all of them, so it comes last.
    for (const { target, text, page: only } of [...words].sort((a, b) => Number(a.page !== null) - Number(b.page !== null))) {
        if (only !== null && only !== shown) continue;
        for (const el of document.querySelectorAll(target)) {
            if (isField(el)) {
                const old = fields.get(el);
                if (!old || el.placeholder !== old.now) fields.set(el, { was: el.placeholder, now: text });
                else old.now = text;
                if (el.placeholder !== text) el.placeholder = text;
                inputs.add(el);
                continue;
            }
            textsOf(el).forEach((node, at) => {
                const now = at === 0 ? text : '';
                const old = written.get(node);
                // The panel wrote something new in the meantime: that is what comes back one day.
                if (!old || node.data !== old.now) written.set(node, { was: node.data, now });
                else old.now = now;
                if (node.data !== now) node.data = now;
                texts.add(node);
            });
        }
    }
    for (const [node, { was, now }] of written) {
        if (texts.has(node)) continue;
        written.delete(node);
        if (node.isConnected && node.data === now) node.data = was;
    }
    for (const [el, { was, now }] of fields) {
        if (inputs.has(el)) continue;
        fields.delete(el);
        if (el.placeholder === now) el.placeholder = was;
    }
    // What was written here is no news.
    watch?.takeRecords();
}

/** Puts the owner's words on this page and keeps them there while the page changes. */
export function showWords(list: readonly Said[]): void {
    if (!list.length && !words.length) return;
    words = list;
    if (!watch) watch = new MutationObserver(() => (next ||= requestAnimationFrame(write)));
    if (list.length) watch.observe(document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['data-roost-page', 'placeholder'] });
    else watch.disconnect();
    write();
}
