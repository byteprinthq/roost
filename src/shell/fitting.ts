/** Icons for entries that bring none of their own: what fits their name, else one nobody beside them has. */
const words: readonly (readonly [string, string])[] = [
    ['players player people members', 'users-round'], ['plugin plugins mod mods addon addons', 'blocks'], ['version versions jar', 'package'], ['shop store buy', 'shopping-bag'], ['bill billing invoice invoices payment', 'receipt'],
    ['ticket tickets support help', 'life-buoy'], ['world worlds map maps', 'map'], ['log logs', 'scroll-text'], ['stat stats statistics chart', 'chart-line'], ['domain domains subdomain dns', 'globe'], ['config configs properties editor', 'sliders-horizontal'],
    ['news announcement announcements message messages', 'megaphone'], ['game games', 'gamepad-2'], ['theme themes design', 'palette'], ['chat zrzur', 'message-circle'], ['icon image images picture', 'image'], ['backup backups', 'archive'], ['ban bans', 'gavel'], ['vote votes', 'vote'], ['tool tools', 'wrench'],
];
const spare = ['compass', 'rocket', 'flame', 'gem', 'swords', 'tent-tree', 'anchor', 'crown', 'dices', 'ghost', 'leaf', 'telescope', 'trophy', 'wand-sparkles', 'zap', 'shell', 'sprout', 'orbit', 'key-round', 'feather', 'bird', 'hammer', 'lamp', 'mountain'];
const plain = new Set(['puzzle', 'circle-dot', 'plug']);

export function fitting(items: readonly { readonly id: string; readonly label: string; readonly icon: string | null }[]): Record<string, string> {
    const taken = new Set(items.flatMap(({ icon }) => (icon && !plain.has(icon) ? [icon] : [])));
    const found: Record<string, string> = {};
    for (const { id, label, icon } of items) {
        // The page of the tool itself has its own mark.
        if (id === 'byteprint') {
            found[id] = 'byteprint';
            continue;
        }
        if (icon && !plain.has(icon)) {
            found[id] = icon;
            continue;
        }
        const said = `${label} ${id}`.toLowerCase().split(/[^a-z]+/);
        const named = words.find(([list, one]) => !taken.has(one) && list.split(' ').some((word) => said.includes(word)))?.[1];
        // The same entry gets the same icon every time, as long as its neighbours stay.
        const start = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
        const other = spare.map((_, at) => spare[(start + at) % spare.length]).find((one) => !taken.has(one));
        const mine = named ?? other ?? 'circle-dot';
        taken.add(mine);
        found[id] = mine;
    }
    return found;
}
