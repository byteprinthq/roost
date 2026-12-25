export const ROW = 4;
export function used(all: readonly string[], one: string): string[] {
    return [one, ...all.filter((other) => other !== one)].slice(0, 30);
}
export function inRow(row: readonly string[], all: readonly string[], one: string): readonly string[] {
    if (row.includes(one)) return row;
    if (row.length < ROW) return [...row, one];
    const age = (id: string) => (all.includes(id) ? all.indexOf(id) : all.length);
    const oldest = row.reduce((a, b) => (age(b) > age(a) ? b : a));
    return row.map((id) => (id === oldest ? one : id));
}
