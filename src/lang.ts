import { lazyView as lazy } from '@pterodactyl/sdk/theme';
import { keyOf } from './key';
import { shared } from './shell/shared';
import files from 'virtual:words';

/**
 * The words of Roost. In the code stands the English text; the other languages are in resources/lang, written by
 * scripts/words.mjs with a name for every text, so that an owner can change them with an extension for languages.
 */
const page = typeof document === 'undefined' ? 'en' : document.documentElement.lang || 'en';
/** The panel's route for words knows two letters: "zh-Hans" is asked for as "zh". */
const short = page.toLowerCase().slice(0, 2);
/** Changes with every version of the words. With it in the address the browser may keep them, without it it asks the panel on every page. */
const revision = (globalThis as { SiteConfiguration?: { extensions?: { id: string; translations?: string }[] } } | undefined)?.SiteConfiguration?.extensions?.find((one) => one.id === 'roost')?.translations;
let words: Record<string, string> = {};

type Values = Record<string, string | number>;
/** "4.88 GiB" in an Arabic sentence would fall apart without marks around it. */
const whole = (value: string | number) => (short === 'ar' && typeof value === 'string' ? `\u2068${value}\u2069` : String(value));
const put = (text: string, values?: Values) => (values ? text.replace(/\{\{(\w+)\}\}/g, (all, name: string) => (name in values ? whole(values[name]) : all)) : text);
let plural: Intl.PluralRules | undefined;

/** A text in the language of the page. `one` is the English form for a single thing, and `count` in the values chooses. */
export function t(text: string, values?: Values, one?: string): string {
    const count = values?.count;
    const key = keyOf(text);
    if (typeof count === 'number' && one !== undefined) {
        if (words[key] === undefined) return put(count === 1 ? one : text, values);
        plural ??= new Intl.PluralRules(page);
        return put(words[`${key}_${plural.select(count)}`] ?? words[key], values);
    }
    return put(words[key] ?? text, values);
}
export { w } from './key';
/** For numbers and dates, with the digits the rest of the panel has. */
export const tongue = `${page}-u-nu-latn`;

/** Turns true when the words came after the page: whatever shows words around every page draws itself again. */
export const late = shared(false);
let shown = false;
/** The words of resources/lang lie beside this file, made by scripts/lang.mjs: the panel is not started for them, and the browser keeps them. */
const brought = () => (files[short] ? files[short]().then((all) => all as Record<string, string>) : added());
/** A language somebody added to the panel: only the panel knows it. Without the panel's own code, because the sign-in page shows before that is loaded. */
const added = () =>
    fetch(`/locales/locale.json?locale=${short}&namespace=ext-roost::ui${revision ? `&revision=${revision}` : ''}`, { headers: { Accept: 'application/json' } })
        .then((answer) => answer.json())
        .then((data: Record<string, Record<string, Record<string, string>>>) => data[short]?.['ext-roost::ui'] ?? {});
const asked = () =>
    brought()
        .then((all) => {
            words = all;
            if (shown) late.set(true);
        })
        // English is better than no page.
        .catch(() => undefined);
/** After eight seconds the page comes without them, in English, and gets them when they are here. */
export const ready: Promise<void> =
    short === 'en' || typeof document === 'undefined'
        ? Promise.resolve()
        : Promise.race([asked(), new Promise<void>((go) => setTimeout(go, 8000))]).then(() => {
              shown = true;
          });
if (short === 'ar' && !document.documentElement.dir) document.documentElement.dir = 'rtl';

/** A part of the panel that waits for its words, so nobody sees a text change its language. Its file is read after them too, so t() also works outside of its functions. */
export const lazyView = ((load: () => Promise<{ default: unknown }>) => lazy(() => ready.then(load))) as typeof lazy;
