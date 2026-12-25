/** The file of a page as its extension names it: register('main', () => import('./chunk.Page.js')). Every build with the panel's own tools looks so; in any other nothing is found and the page loads as ever. */
export function fileOf(code: string, screen: string): string | null {
    const at = new RegExp(`\\.register\\(\\s*[\`'"]${screen.replace(/[^\w-]/g, '\\$&')}[\`'"]\\s*,`).exec(code);
    if (!at) return null;
    const rest = code.slice(at.index + at[0].length, at.index + at[0].length + 400).split('.register(')[0];
    return /\bimport\(\s*[`'"](\.\/[\w./-]+\.js)[`'"]\s*\)/.exec(rest)?.[1] ?? null;
}
