import { blocksOf, groupOf, kinds, own, start, type Kind } from '../board/blocks';
import { same, type Rule, type Set } from '../rules';
import type { Gone, Part } from './bridge';
import type { Lists } from './work';
import { t } from '../lang';

/** What the owner is changing: which part, and when it counts. */
export interface Aim {
    readonly parts: readonly Part[];
    readonly at: number;
    readonly target: number;
    readonly where: Rule['where'];
    readonly state: Rule['state'];
    readonly scheme: Rule['scheme'];
    /** Only on the page it was picked on. */
    readonly page: string | null;
    /** Chosen beside it with Shift: they change together. */
    readonly more: readonly { readonly part: Part; readonly page: string | null }[];
}
const ONE = t('Only this one');
const pageFor = (part: Part, page: string) => (part.everywhere || part.targets[0].label !== ONE ? null : page);
/** The first aim at a part: this one only, and only here when it has no place in the menu. */
export const aimAt = (parts: readonly Part[], at: number, page: string, from?: Aim | null): Aim => ({ parts, at, target: 0, where: from?.where ?? 'all', state: 'normal', scheme: from?.scheme ?? 'both', page: pageFor(parts[at], page), more: [] });

const first = (part: Part) => part.targets[0].target;
/** With Shift: takes a part in beside the others, or out again. */
export function aimMore(aim: Aim, part: Part, page: string): Aim | null {
    if (aim.more.some((one) => first(one.part) === first(part))) return { ...aim, more: aim.more.filter((one) => first(one.part) !== first(part)) };
    if (first(aim.parts[aim.at]) !== first(part)) return { ...aim, target: 0, more: [...aim.more, { part, page: pageFor(part, page) }] };
    const [next, ...more] = aim.more;
    return next ? { ...aim, parts: [next.part], at: 0, target: 0, page: next.page, more } : null;
}

export const ruleOf = (aim: Aim): Rule => {
    const part = aim.parts[aim.at];
    return { target: part.targets[aim.target].target, name: part.name.slice(0, 80), where: aim.where, state: aim.state, scheme: aim.scheme, page: aim.page, off: false, set: {} };
};
/** One empty rule for each part that is chosen. */
export const rulesOf = (aim: Aim): Rule[] => [ruleOf(aim), ...aim.more.map(({ part, page }) => ({ ...ruleOf(aim), target: first(part), name: part.name.slice(0, 80), page }))];

/** The rules with this one set anew. Without details it goes away. */
function withRule(rules: readonly Rule[], rule: Rule): Rule[] {
    const at = rules.findIndex((one) => same(one, rule));
    if (!Object.keys(rule.set).length) return rules.filter((_, index) => index !== at);
    return at < 0 ? [...rules, rule] : rules.map((one, index) => (index === at ? rule : one));
}
/** Changes the details of some parts. `next` gets what each one has so far. */
export const setOn = (rules: readonly Rule[], these: readonly Rule[], next: (set: Set) => Set): Rule[] =>
    these.reduce<Rule[]>((all, one) => {
        const old = all.find((other) => same(other, one)) ?? one;
        return withRule(all, { ...old, set: next(old.set) });
    }, [...rules]);
export const without = (set: Set, ...names: string[]): Set => Object.fromEntries(Object.entries(set).filter(([name]) => !names.includes(name)));

/** The page itself is neither moved nor removed. */
export const stays = (aim: Aim) => [aim.parts[aim.at], ...aim.more.map((one) => one.part)].some((part) => part.stays);

/** The lists without the chosen parts. */
export function removed(lists: Lists, aim: Aim): Partial<Lists> {
    let { rules, hidden, boards } = lists;
    const away = (gone: Gone | null, rule: Rule) => {
        if (gone && 'entry' in gone) hidden = [...new globalThis.Set([...hidden, gone.entry])];
        else if (gone && 'board' in gone) boards = { ...boards, [gone.board]: blocksOf(boards, gone.board).filter((one) => one.id !== gone.block) };
        else rules = setOn(rules, [{ ...rule, target: gone && 'target' in gone ? gone.target : rule.target, state: 'normal' }], (set) => ({ ...set, hidden: true }));
    };
    const [main, ...more] = rulesOf(aim);
    // "Every tile" goes by its name, only this one with the boxes that hold it.
    away(aim.target === 0 && aim.where === 'all' && aim.scheme === 'both' ? aim.parts[aim.at].gone : null, main);
    more.forEach((rule, at) => away(aim.where === 'all' && aim.scheme === 'both' ? aim.more[at].part.gone : null, rule));
    return { rules, hidden, boards };
}

export interface Away {
    readonly key: string;
    readonly name: string;
    readonly page: string | null;
    readonly back: Partial<Lists>;
}
/** Everything that was removed, with the way back. Blocks somebody added are gone for good; undo brings those. */
export function awayOf(lists: Lists, nameOf: (entry: string) => string): Away[] {
    const { rules, hidden, boards } = lists;
    const blocks = (Object.keys(start) as ('home' | 'server')[]).flatMap((page) => {
        const now = blocksOf(boards, page);
        const gone = (Object.keys(kinds) as Kind[]).filter((kind) => (kinds[kind].on as readonly string[]).includes(groupOf(page)) && !own.includes(kind) && start[page].some((one) => one.kind === kind) && !now.some((one) => one.kind === kind));
        return gone.map((kind) => ({ key: `${page}:${kind}`, name: t(kinds[kind].name), page: page as string | null, back: { boards: { ...boards, [page]: [...now, start[page].find((one) => one.kind === kind)!] } } }));
    });
    return [
        ...rules.filter((rule) => rule.set.hidden).map((rule) => ({ key: `${rule.target}${rule.where}${rule.scheme}${rule.page}`, name: rule.name || rule.target, page: rule.page, back: { rules: setOn(rules, [rule], (set) => without(set, 'hidden')) } })),
        ...hidden.map((key) => ({ key, name: nameOf(key), page: null, back: { hidden: hidden.filter((one) => one !== key) } })),
        ...blocks,
    ];
}
