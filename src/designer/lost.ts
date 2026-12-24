import type { Rule } from '../rules';
import type { Said } from '../said';
import { setOn } from './aim';
import type { Part } from './bridge';
import type { Lists } from './work';

/** What the preview could not find, by page and kind of screen: "server/files phone". */
export type Seen = Readonly<Record<string, readonly string[]>>;
export const seenAs = (page: string, phone: boolean) => `${page} ${phone ? 'phone' : 'computer'}`;

/** A change that has no part to count for. */
export type Lost = { readonly rule: Rule } | { readonly said: Said };
export const itemOf = (one: Lost) => ('rule' in one ? one.rule : one.said);

/** Only what was looked for on a computer and on a phone counts as lost. What is meant for every page, once all of them were looked at. */
export function lostOf({ rules, words }: Lists, seen: Seen, whole: boolean): Lost[] {
    const lost = ({ target, page }: Rule | Said) => {
        const looked = page === null ? (whole ? Object.keys(seen) : []) : [seenAs(page, false), seenAs(page, true)];
        return looked.length > 0 && looked.every((one) => seen[one]?.includes(target));
    };
    return [...rules.filter(lost).map((rule) => ({ rule })), ...words.filter(lost).map((said) => ({ said }))];
}

/** Gives a change to the part somebody pressed. What was changed there already stays. */
export function placeOn(lists: Lists, one: Lost, part: Part, page: string): Partial<Lists> {
    const its = { target: part.targets[0].target, name: part.name.slice(0, 80), page: part.everywhere ? null : page };
    if ('said' in one) return { words: [...lists.words.filter((other) => other !== one.said && !(other.target === its.target && other.page === its.page)), { ...one.said, ...its }] };
    const target = one.rule.set.hidden && part.gone && 'target' in part.gone ? part.gone.target : its.target;
    return { rules: setOn(lists.rules.filter((other) => other !== one.rule), [{ ...one.rule, ...its, target, set: {} }], (set) => ({ ...one.rule.set, ...set })) };
}
/** Without this change. */
export const dropLost = (lists: Lists, one: Lost): Partial<Lists> => ('rule' in one ? { rules: lists.rules.filter((other) => other !== one.rule) } : { words: lists.words.filter((other) => other !== one.said) });
