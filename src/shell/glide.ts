import { useLayoutEffect, useRef, type RefObject } from 'react';

/** Whether somebody turned movement off, here or on their device. */
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.roostMotion === 'none';
export const EASE = 'cubic-bezier(0.2, 0.7, 0.3, 1)';

/** Remembers where things lie. Call what it returns after the page changed: whatever moved glides to its new place. */
export function remember(things: Iterable<Element>): () => void {
    if (still()) return () => undefined;
    const before = [...things].slice(0, 160).map((one) => [one, one.getBoundingClientRect()] as const);
    return () => {
        for (const [one, from] of before) {
            const to = one.isConnected ? one.getBoundingClientRect() : null;
            if (!to?.width || !from.width || (Math.abs(from.x - to.x) < 1 && Math.abs(from.y - to.y) < 1)) continue;
            one.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: 'none' }], { duration: 220, easing: EASE, composite: 'add' });
        }
    };
}

/** What leaves shrinks and fades first. */
export async function shrink(things: Iterable<Element>): Promise<void> {
    if (still()) return;
    const ends = [...things].slice(0, 40).map((one) => one.animate([{}, { opacity: 0, transform: 'scale(0.86)' }], { duration: 150, easing: 'ease-in', fill: 'forwards' }));
    await Promise.all(ends.map((one) => one.finished.catch(() => undefined)));
    // The page has taken them away by the time the next picture is drawn.
    setTimeout(() => ends.forEach((one) => one.cancel()), 60);
}
export function grow(things: Iterable<Element>): void {
    if (still()) return;
    for (const one of [...things].slice(0, 40)) one.animate([{ opacity: 0, transform: 'scale(0.86)' }, {}], { duration: 200, easing: EASE });
}

/** Things of a list, each with a data-id, glide when `key` says their order or place changed. */
export function useGlide(box: RefObject<HTMLElement | null>, key: string): void {
    const places = useRef(new Map<string, { x: number; y: number }>());
    const last = useRef(key);
    const looked = useRef(0);
    useLayoutEffect(() => {
        const root = box.current;
        // With hundreds of servers a number changes many times a second, and measuring all of them each time is most of the work.
        if (!root || (last.current === key && performance.now() - looked.current < 1000)) return;
        looked.current = performance.now();
        const zero = root.getBoundingClientRect();
        const now = new Map<string, { x: number; y: number }>();
        for (const one of root.querySelectorAll<HTMLElement>('[data-glide]')) {
            const { x, y } = one.getBoundingClientRect();
            const to = { x: x - zero.x, y: y - zero.y };
            const from = places.current.get(one.dataset.glide!);
            now.set(one.dataset.glide!, to);
            if (last.current === key || !from || still() || Math.hypot(from.x - to.x, from.y - to.y) < 1) continue;
            one.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: 'none' }], { duration: 220, easing: EASE });
        }
        places.current = now;
        last.current = key;
    });
}
