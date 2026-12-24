import type { Spot } from '../look';

/** Lets somebody pull the pieces of the sign-in page to one of nine places. Returns how to stop. */
export function moveSpots(root: HTMLElement, onDrop: (piece: 'form' | 'words', spot: Spot) => void): () => void {
    const down = (event: PointerEvent) => {
        const piece = (event.target as Element).closest<HTMLElement>('[data-piece]');
        if (!piece || event.button !== 0) return;
        event.preventDefault();
        const name = piece.dataset.piece as 'form' | 'words';
        const beside = root.querySelector('[data-signin="side"]') !== null;
        // Beside a picture the words stay on it; the form can change sides, so it moves over the whole page.
        const field = name === 'words' && beside ? (root.querySelector<HTMLElement>('section[data-field="words"]') ?? root) : root;
        const box = field.getBoundingClientRect();
        const grid = document.createElement('div');
        grid.className = 'roost-spot-grid';
        Object.assign(grid.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
        grid.append(...Array.from({ length: 9 }, () => document.createElement('span')));
        let moved = false;
        let at = -1;
        const move = (next: PointerEvent) => {
            const [dx, dy] = [next.clientX - event.clientX, next.clientY - event.clientY];
            if (!moved && Math.hypot(dx, dy) < 6) return;
            if (!moved) root.append(grid);
            moved = true;
            piece.classList.add('roost-carried');
            piece.style.transform = `translate(${dx}px, ${dy}px)`;
            const third = (value: number, from: number, size: number) => Math.min(2, Math.max(0, Math.floor(((value - from) / size) * 3)));
            at = third(next.clientY, box.top, box.height) * 3 + third(next.clientX, box.left, box.width);
            [...grid.children].forEach((cell, index) => cell.toggleAttribute('data-on', index === at));
        };
        const end = (last: Event) => {
            removeEventListener('pointermove', move);
            removeEventListener('pointerup', end);
            removeEventListener('pointercancel', end);
            grid.remove();
            piece.classList.remove('roost-carried');
            piece.style.transform = '';
            if (!moved || last.type !== 'pointerup') return;
            const column = getComputedStyle(root).direction === 'rtl' ? 2 - (at % 3) : at % 3;
            onDrop(name, `${'tmb'[Math.floor(at / 3)]}${'lcr'[column]}` as Spot);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', end);
        addEventListener('pointercancel', end);
    };
    root.addEventListener('pointerdown', down);
    return () => root.removeEventListener('pointerdown', down);
}
