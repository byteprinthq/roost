import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { MoveDiagonal2, X } from 'lucide-react';
import { board, picked, type Arranger } from '../shell/state';
import { draw, sizeOf, spanOf } from './Board';
import { kinds, limits, type Block, type BoardName } from './blocks';
import { shrink } from '../shell/glide';
import { useSort } from './drag';
import { t } from '../lang';

const within = (value: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, Math.round(value)));

/** The same page while it is arranged: blocks can be picked up, made larger and taken away. */
export default function Edit({ name, blocks, page, edit }: { name: BoardName; blocks: readonly Block[]; page: (block: Block) => ReactNode; edit: Arranger }) {
    const box = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState<Block | null>(null);
    const chosen = picked.use();
    const set = (next: readonly Block[]) => edit.setBoard(name, next);
    const order = useSort(
        box,
        blocks.map((one) => one.id),
        ':scope > .roost-cell',
        (ids) => set(ids.map((id) => blocks.find((one) => one.id === id)!))
    );
    const list = order.flatMap((id) => blocks.filter((one) => one.id === id));
    useEffect(() => {
        board.set(name);
        return () => {
            board.set(null);
            picked.set(null);
        };
    }, [name]);

    const grow = (event: PointerEvent<HTMLElement>, block: Block) => {
        event.preventDefault();
        const handle = event.currentTarget;
        const cell = handle.closest('.roost-cell')!.getBoundingClientRect();
        const frame = box.current!;
        const column = frame.getBoundingClientRect().width / 12;
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
        const rtl = getComputedStyle(frame).direction === 'rtl';
        const free = !kinds[block.kind].auto || block.kind === 'stage';
        let next = block;
        handle.setPointerCapture(event.pointerId);
        const move = (now: globalThis.PointerEvent) => {
            const w = within((rtl ? cell.right - now.clientX : now.clientX - cell.left) / column, limits.w);
            const tall = Math.abs(now.clientY - event.clientY) > 12 || block.h > 0;
            const h = free && tall ? within((now.clientY - cell.top) / rem + 1, limits.h) : block.h;
            if (w !== next.w || h !== next.h) setSize((next = { ...block, w, h }));
        };
        const end = (last: globalThis.PointerEvent) => {
            handle.removeEventListener('pointermove', move);
            handle.removeEventListener('pointerup', end);
            handle.removeEventListener('pointercancel', end);
            setSize(null);
            if (last.type === 'pointerup' && next !== block) set(blocks.map((one) => (one.id === block.id ? next : one)));
        };
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', end);
        handle.addEventListener('pointercancel', end);
    };
    /** Shrinks first, then the others close the gap. The page itself always stays. */
    const away = async (block: Block) => {
        const cells = [...(box.current?.querySelectorAll<HTMLElement>(':scope > .roost-cell') ?? [])];
        await shrink(cells.filter((cell) => cell.dataset.id === block.id));
        set(blocks.filter((one) => one.id !== block.id));
    };
    /** Arrow keys move a block, with Shift they change its size, Delete takes it away. */
    const press = (event: KeyboardEvent, block: Block) => {
        const at = blocks.indexOf(block);
        const on = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
        const step = { ArrowLeft: -on, ArrowUp: -1, ArrowRight: on, ArrowDown: 1 }[event.key];
        if ((event.key === 'Delete' || event.key === 'Backspace') && block.kind !== 'page') void away(block);
        else if (step && event.shiftKey) {
            const wide = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
            if (!wide && kinds[block.kind].auto && block.kind !== 'stage') return;
            const part = wide ? { w: within(block.w + step, limits.w) } : { h: within((block.h || 20) + step, limits.h) };
            set(blocks.map((one) => (one === block ? { ...one, ...part } : one)));
        } else if (step && blocks[at + step]) {
            const next = [...blocks];
            next.splice(at + step, 0, ...next.splice(at, 1));
            set(next);
        } else return;
        event.preventDefault();
        event.stopPropagation();
    };

    return (
        <div ref={box} className='roost-board roost-arranging' data-board={name}>
            {list.map((block) => {
                const shown = size?.id === block.id ? size : block;
                const title = block.title || t(kinds[block.kind].name);
                return (
                    <div key={block.id} className='roost-cell' data-id={block.id} data-kind={block.kind} data-span={spanOf(shown)} data-picked={chosen === block.id} data-sizing={size?.id === block.id} style={sizeOf(shown)}>
                        <div className='h-full min-w-0' inert>
                            {draw(shown, page)}
                        </div>
                        <button
                            type='button'
                            className='roost-grab'
                            aria-label={t('{{name}}: arrows move it, Shift and arrows change its size', { name: title })}
                            aria-pressed={chosen === block.id}
                            onClick={() => picked.set(block.id)}
                            onKeyDown={(event) => press(event, block)}
                        >
                            <span className='roost-tag'>
                                {title}
                                {size?.id === block.id && <b className='ps-2 tabular-nums'>{shown.h ? `${shown.w} × ${shown.h}` : shown.w}</b>}
                            </span>
                        </button>
                        {block.kind !== 'page' && (
                            <button type='button' data-nodrag aria-label={t('Remove {{name}}', { name: title })} onClick={() => void away(block)} className='roost-tag roost-away'>
                                <X className='size-4' aria-hidden />
                            </button>
                        )}
                        <span data-nodrag aria-hidden onPointerDown={(event) => grow(event, block)} className='roost-tag roost-grow'>
                            <MoveDiagonal2 className='size-4 rtl:-scale-x-100' />
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
