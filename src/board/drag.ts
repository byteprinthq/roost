import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.roostMotion === 'none';

/**
 * Things you pick up and put between others, like the icons on a phone. The picked one follows the finger,
 * the others make room at once. `cells` finds them in the box, in the order of `ids`.
 */
export function useSort(box: RefObject<HTMLElement | null>, ids: readonly string[], cells: string, onSort: ((ids: string[]) => void) | null) {
    const [order, setOrder] = useState<readonly string[] | null>(null);
    const now = order ?? ids;
    const live = useRef({ now, onSort });
    live.current = { now, onSort };
    const places = useRef(new Map<string, DOMRect>());
    const on = onSort !== null;
    const key = ids.join();

    // The new order arrived from outside: nothing is in the air any more.
    useLayoutEffect(() => setOrder(null), [key]);

    // Everything that got another place glides there.
    const shown = now.join();
    useLayoutEffect(() => {
        if (!on || !box.current) return;
        const before = places.current;
        const after = new Map<string, DOMRect>();
        [...box.current.querySelectorAll<HTMLElement>(cells)].filter((cell) => !cell.classList.contains('roost-lifted')).forEach((cell, at) => {
            const id = live.current.now[at];
            const to = cell.getBoundingClientRect();
            after.set(id, to);
            const from = before.get(id);
            if (!from || still() || (Math.abs(from.x - to.x) < 1 && Math.abs(from.y - to.y) < 1)) return;
            cell.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
        });
        places.current = after;
    }, [shown, on, box, cells]);

    useLayoutEffect(() => {
        const root = box.current;
        if (!root || !on) return;
        const all = () => [...root.querySelectorAll<HTMLElement>(cells)];
        const down = (event: PointerEvent) => {
            const target = event.target as Element;
            const cell = all().find((one) => one.contains(target));
            if (event.button !== 0 || !cell || target.closest('[data-nodrag]')) return;
            const id = live.current.now[all().indexOf(cell)];
            const rect = cell.getBoundingClientRect();
            const [x, y] = [event.clientX, event.clientY];
            let ghost: HTMLElement | null = null;
            let over: string | null = null;
            let turned = { time: 0, x, y };

            const move = (next: PointerEvent) => {
                if (next.pointerId !== event.pointerId) return;
                const [dx, dy] = [next.clientX - x, next.clientY - y];
                if (!ghost) {
                    if (Math.hypot(dx, dy) < 6) return;
                    ghost = cell.cloneNode(true) as HTMLElement;
                    ghost.removeAttribute('id');
                    ghost.inert = true;
                    Object.assign(ghost.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, margin: '0', zIndex: '70', pointerEvents: 'none' });
                    ghost.classList.add('roost-lifted');
                    root.append(ghost);
                    // A box around it may move what is fixed.
                    const lies = ghost.getBoundingClientRect();
                    ghost.style.left = `${2 * rect.left - lies.left}px`;
                    ghost.style.top = `${2 * rect.top - lies.top}px`;
                    root.dataset.dragging = id;
                    // Where everything lies when it starts.
                    all().filter((one) => one !== ghost).forEach((one, at) => places.current.set(live.current.now[at], one.getBoundingClientRect()));
                }
                next.preventDefault();
                ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.03)`;
                // The page moves on when you hold something at its edge.
                if (next.clientY < 60) scrollBy(0, -14);
                else if (next.clientY > innerHeight - 60) scrollBy(0, 14);
                place(next, false);
            };
            /** Makes room where the finger is. */
            const place = (next: PointerEvent, last: boolean) => {
                const list = all().filter((one) => one !== ghost);
                // Let go: what counts is where things belong, not where they are gliding right now.
                if (last) list.forEach((one) => one.getAnimations().forEach((glide) => glide.finish()));
                const at = list.findIndex((one) => {
                    const r = one.getBoundingClientRect();
                    return next.clientX >= r.left && next.clientX <= r.right && next.clientY >= r.top && next.clientY <= r.bottom;
                });
                const to = at < 0 ? null : live.current.now[at];
                if (to === over && to !== id) return;
                over = to;
                // A moment between two moves, so things of different sizes do not jump back and forth.
                const early = last ? Math.hypot(next.clientX - turned.x, next.clientY - turned.y) < 12 : next.timeStamp - turned.time < 240;
                if (to === null || to === id || early) {
                    if (to !== id) over = null;
                    return;
                }
                turned = { time: next.timeStamp, x: next.clientX, y: next.clientY };
                const ordered = [...live.current.now];
                ordered.splice(ordered.indexOf(to), 0, ...ordered.splice(ordered.indexOf(id), 1));
                live.current.now = ordered;
                setOrder(ordered);
            };
            const end = (last: Event) => {
                removeEventListener('pointermove', move);
                removeEventListener('pointerup', end);
                removeEventListener('pointercancel', end);
                removeEventListener('keydown', escape, true);
                if (!ghost) return;
                // Thrown quickly, it still goes where it was let go.
                if (last.type === 'pointerup') place(last as PointerEvent, true);
                ghost.remove();
                delete root.dataset.dragging;
                if (last.type === 'pointerup') {
                    // Letting go is not a click on what you carried.
                    const stop = (click: Event) => (click.preventDefault(), click.stopPropagation());
                    addEventListener('click', stop, { capture: true, once: true });
                    setTimeout(() => removeEventListener('click', stop, { capture: true }), 50);
                    if (live.current.now.join() !== key) live.current.onSort?.([...live.current.now]);
                } else setOrder(null);
            };
            const escape = (press: KeyboardEvent) => {
                if (press.key !== 'Escape') return;
                press.stopPropagation();
                end(press);
            };
            addEventListener('pointermove', move, { passive: false });
            addEventListener('pointerup', end);
            addEventListener('pointercancel', end);
            addEventListener('keydown', escape, true);
        };
        const no = (event: Event) => event.preventDefault();
        root.addEventListener('pointerdown', down);
        root.addEventListener('dragstart', no);
        return () => {
            root.removeEventListener('pointerdown', down);
            root.removeEventListener('dragstart', no);
        };
    }, [on, key, box, cells]);

    return now;
}
