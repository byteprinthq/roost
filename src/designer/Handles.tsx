import { useEffect, useRef } from 'react';
import { goodTarget } from '../rules';

interface Box {
    left: number;
    top: number;
    right: number;
    bottom: number;
}
const NEAR = 6;
const find = (target: string): Element[] => {
    try {
        return goodTarget(target) ? [...document.querySelectorAll(target)].filter((one) => one.getClientRects().length > 0) : [];
    } catch {
        return [];
    }
};
export const chosenOf = (targets: readonly string[]): Element[] => [...new Set(targets.flatMap(find))];

/** Edges and middles of what lies around a part, for it to catch on. */
function linesAround(el: Element, chosen: readonly Element[]): { x: number[]; y: number[] } {
    const boxes: Box[] = [];
    for (let node: Element | null = el, deep = 0; node?.parentElement && node !== document.body && deep < 4; node = node.parentElement, deep++) {
        boxes.push(node.parentElement.getBoundingClientRect());
        for (const one of node.parentElement.children) if (one !== node && !chosen.includes(one)) boxes.push(one.getBoundingClientRect());
    }
    const good = boxes.filter((box) => box.right - box.left > 4 && box.bottom - box.top > 4).slice(0, 80);
    return { x: good.flatMap((box) => [box.left, (box.left + box.right) / 2, box.right]), y: good.flatMap((box) => [box.top, (box.top + box.bottom) / 2, box.bottom]) };
}
/** The way from one of these edges to the nearest line, when it is a short one. */
function nearest(edges: readonly number[], lines: readonly number[]): { by: number; line: number } | null {
    let best: { by: number; line: number } | null = null;
    for (const edge of edges) for (const line of lines) if (Math.abs(line - edge) <= NEAR && (!best || Math.abs(line - edge) < Math.abs(best.by))) best = { by: line - edge, line };
    return best;
}

export type Pull = (id: number, x: number, y: number, size?: { width?: number; height?: number }) => void;

/**
 * The frame around what is chosen. Pulling the part moves it, pulling a handle changes its size, and lines show when it
 * meets the edge or the middle of something beside it. With Ctrl held nothing catches.
 */
export default function Handles({ targets, edit, pull }: { targets: readonly string[]; edit: boolean; pull: Pull }) {
    const layer = useRef<HTMLDivElement>(null);
    const latest = useRef(pull);
    latest.current = pull;
    const key = targets.join('|');

    useEffect(() => {
        const root = layer.current;
        if (!root || !targets.length) return;
        const [main, note, lineX, lineY] = ['.roost-chosen', '.roost-size', '.roost-guide-x', '.roost-guide-y'].map((name) => root.querySelector<HTMLElement>(name)!);
        const others = root.querySelector<HTMLElement>('.roost-others')!;
        let frame = 0;
        let pulling: { id: number; x: number; y: number; held: Element; side: string; box: DOMRect; lines: { x: number[]; y: number[] }; far: boolean } | null = null;
        let all = chosenOf(targets);
        let looked = 0;
        const first = () => all[0];
        const put = (el: HTMLElement, box: DOMRect | null) => {
            el.hidden = !box;
            if (box) Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        };
        // Follows the parts while the page scrolls, loads and moves.
        const follow = (time: number) => {
            if (time - looked > 200 || !first()?.isConnected) {
                looked = time;
                all = chosenOf(targets);
            }
            const list = all.slice(1, 60);
            while (others.children.length < list.length) others.append(Object.assign(document.createElement('i'), { className: 'roost-other' }));
            [...others.children].forEach((one, at) => put(one as HTMLElement, list[at]?.getBoundingClientRect() ?? null));
            put(main, first()?.getBoundingClientRect() ?? null);
            if (first()) {
                const css = getComputedStyle(first());
                // A piece in the middle of a line of text has no size of its own.
                main.dataset.sizes = css.display === 'inline' && !['svg', 'img'].includes(first().localName) ? 'no' : css.direction;
            }
            frame = requestAnimationFrame(follow);
        };
        frame = requestAnimationFrame(follow);

        const down = (event: PointerEvent) => {
            const el = first();
            if (!edit || event.button !== 0 || event.altKey || event.shiftKey || !el || !(event.target instanceof Element)) return;
            const side = event.target.closest<HTMLElement>('[data-side]')?.dataset.side ?? '';
            if (!side && !all.some((one) => one.contains(event.target as Element))) return;
            pulling = { id: Date.now(), x: event.clientX, y: event.clientY, held: event.target, side, box: el.getBoundingClientRect(), lines: linesAround(el, all), far: side !== '' };
        };
        const move = (event: PointerEvent) => {
            if (!pulling) return;
            const { box, side, lines, id } = pulling;
            let [x, y] = [event.clientX - pulling.x, event.clientY - pulling.y];
            if (!pulling.far && Math.hypot(x, y) < 5) return;
            if (!root.hasAttribute('data-pulling')) pulling.held.setPointerCapture?.(event.pointerId);
            pulling.far = true;
            root.dataset.pulling = '';
            const free = event.ctrlKey || event.metaKey;
            // Shift keeps a pulled part on its line.
            if (!side && event.shiftKey) [x, y] = Math.abs(x) > Math.abs(y) ? [x, 0] : [0, y];
            const [byX, byY] = side
                ? [side.includes('e') ? nearest([box.right + x], lines.x) : side.includes('w') ? nearest([box.left + x], lines.x) : null, side.includes('s') ? nearest([box.bottom + y], lines.y) : null]
                : [nearest([box.left + x, (box.left + box.right) / 2 + x, box.right + x], lines.x), nearest([box.top + y, (box.top + box.bottom) / 2 + y, box.bottom + y], lines.y)];
            if (!free) [x, y] = [x + (byX?.by ?? 0), y + (byY?.by ?? 0)];
            lineX.hidden = free || !byX;
            lineY.hidden = free || !byY;
            if (byX) lineX.style.left = `${byX.line}px`;
            if (byY) lineY.style.top = `${byY.line}px`;
            note.hidden = false;
            if (side) {
                const width = side.includes('e') ? Math.max(8, Math.round(box.width + x)) : side.includes('w') ? Math.max(8, Math.round(box.width - x)) : undefined;
                const height = side.includes('s') ? Math.max(8, Math.round(box.height + y)) : undefined;
                note.textContent = `${width ?? Math.round(box.width)} × ${height ?? Math.round(box.height)}`;
                latest.current(id, 0, 0, { width, height });
            } else {
                // What is saved is a way from the start of the line, so it is right for people who read from the other side too.
                const away = Math.round(getComputedStyle(root).direction === 'rtl' ? -x : x) + 0;
                note.textContent = `${away}, ${Math.round(y)}`;
                latest.current(id, away, Math.round(y));
            }
        };
        const up = () => {
            // The click that follows belongs to the pull.
            if (pulling?.far) root.dataset.pulled = String(Date.now());
            pulling = null;
            delete root.dataset.pulling;
            lineX.hidden = lineY.hidden = note.hidden = true;
        };
        addEventListener('pointerdown', down, true);
        addEventListener('pointermove', move, true);
        addEventListener('pointerup', up, true);
        addEventListener('pointercancel', up, true);
        return () => {
            cancelAnimationFrame(frame);
            main.hidden = true;
            others.replaceChildren();
            removeEventListener('pointerdown', down, true);
            removeEventListener('pointermove', move, true);
            removeEventListener('pointerup', up, true);
            removeEventListener('pointercancel', up, true);
        };
    }, [key, edit]);

    return (
        <div ref={layer} data-roost-tool className='roost-handles' aria-hidden>
            <div className='roost-others' />
            <div className='roost-chosen' hidden>
                {edit && (
                    <>
                        <b data-side='e' />
                        <b data-side='w' />
                        <b data-side='s' />
                        <b data-side='se' />
                        <b data-side='sw' />
                        <span className='roost-size tabular-nums' hidden />
                    </>
                )}
                {!edit && <span className='roost-size' hidden />}
            </div>
            <i className='roost-guide-x' hidden />
            <i className='roost-guide-y' hidden />
        </div>
    );
}
