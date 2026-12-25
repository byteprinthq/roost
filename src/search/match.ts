/** One text as people type it: without accents, Arabic without its marks and in one spelling, small letters. */
export function plain(text: string): string {
    return text
        .normalize('NFKD')
        .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640\u2066-\u2069]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/ß/g, 'ss')
        .replace(/ё/gi, 'е')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}
/** "اللاعبون" is found by "لاعبون" too. */
const partsOf = (text: string) => text.split(' ').flatMap((word) => (/^ال\p{L}{3,}/u.test(word) ? [word, word.slice(2)] : [word])).filter(Boolean);

/** How many letters are wrong, missing, too many or swapped, at most `limit`; more counts as limit + 1. */
export function wrong(a: string, b: string, limit: number): number {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let two: number[] = [];
    let one = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const row = [i];
        for (let j = 1; j <= b.length; j++) {
            row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
        }
        if (Math.min(...row) > limit) return limit + 1;
        [two, one] = [one, row];
    }
    return one[b.length];
}

/** How well one typed word fits one text: 0 not at all. */
function fit(word: string, text: string, parts: readonly string[]): number {
    if (text === word) return 100;
    if (text.startsWith(word)) return 90;
    if (parts.includes(word)) return 85;
    if (parts.some((part) => part.startsWith(word))) return 75;
    if (word.length > 1 && text.includes(word)) return 50;
    const limit = word.length > 7 ? 2 : word.length > 3 ? 1 : 0;
    if (!limit) return 0;
    // Somebody still typing has not come to the end of the word, so its beginning counts too.
    const off = Math.min(...parts.flatMap((part) => [wrong(word, part, limit), ...[-1, 0, 1].map((more) => wrong(word, part.slice(0, word.length + more), limit))]));
    return off <= limit ? 40 - off * 8 : 0;
}

/** How well a search fits something with these names, the most important first. Every word has to be found somewhere. */
export function score(term: string, names: readonly string[]): number {
    const wanted = plain(term).split(' ').filter(Boolean);
    if (!wanted.length) return 0;
    const texts = names.map(plain).filter(Boolean).map((text) => [text, partsOf(text)] as const);
    let sum = 0;
    for (const word of wanted) {
        const best = Math.max(0, ...texts.map(([text, parts], n) => fit(word, text, parts) - n * 6));
        if (best <= 0) return 0;
        sum += best;
    }
    // The whole term as it stands says more than its words one by one.
    return sum / wanted.length + (wanted.length > 1 && texts.some(([text]) => text.includes(wanted.join(' '))) ? 20 : 0);
}
