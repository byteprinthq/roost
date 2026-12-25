/** Items as the owner ordered them. New ones, such as those of a new extension, come last. */
export function arranged<T extends { readonly id: string }>(items: readonly T[], order: readonly string[] | undefined): T[] {
    if (!order?.length) return [...items];
    const place = (item: T) => (order.includes(item.id) ? order.indexOf(item.id) : order.length);
    return [...items].sort((a, b) => place(a) - place(b));
}
