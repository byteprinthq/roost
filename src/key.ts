/** Marks a text that stands outside of a page and is translated where it is shown. */
export const w = <Text extends string>(text: Text): Text => text;

/** Names an extension for languages reads for itself: the name of our page, our sentence, our lines in the activity log. */
const kept = ['menu', 'description', 'activity'];

/** The name of a text in the word files: its first words, and a number that keeps long ones apart. scripts/words.mjs uses it too. */
export function keyOf(text: string): string {
    const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
    const plain = words.slice(0, 5).join('_');
    if (words.length <= 5 && /^[\w ]+$/.test(text) && text === text[0].toUpperCase() + text.slice(1).toLowerCase()) return kept.includes(plain) ? `${plain}_word` : plain;
    let sum = 7;
    for (const one of text) sum = (Math.imul(sum, 31) + one.codePointAt(0)!) >>> 0;
    return `${plain || 'text'}_${sum.toString(36)}`;
}
