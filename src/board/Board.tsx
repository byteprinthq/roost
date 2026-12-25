import { lazy, Suspense, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { usePanelLocation } from '@pterodactyl/sdk';
import { useContent } from '../content';
import { pageOf } from '../rules';
import { arranger } from '../shell/state';
import Own from './Own';
import { blocksOf, kinds, own, type Block, type BoardName } from './blocks';

const Edit = lazy(() => import('./Edit'));

export const sizeOf = ({ w, h }: Block): CSSProperties => ({ '--w': w, '--m': w < 6 ? 4 : w < 7 ? 6 : w < 10 ? 8 : 12, '--h': h || 8 }) as CSSProperties;
export const spanOf = ({ w }: Block) => (w <= 3 ? 's' : 'l');

/** As high as what is in it: counts the rows its content needs. */
export function Fit({ children }: { children: ReactNode }) {
    const inner = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const element = inner.current;
        const cell = element?.closest<HTMLElement>('.roost-cell');
        if (!element || !cell) return;
        const measure = () => {
            // The panel keeps the page of the console on every page of a server, only hidden: what was measured last stays.
            if (!element.offsetWidth) return;
            const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
            const height = element.offsetHeight;
            // Nothing in it takes no room, for example a large picture on a phone.
            cell.toggleAttribute('data-empty', height === 0);
            cell.style.setProperty('--h', String(Math.ceil(height / rem + 1)));
        };
        // The browser tells the first height too, still before it paints. Asked for here, it had to work out the whole page in between.
        const watch = new ResizeObserver(measure);
        watch.observe(element);
        return () => watch.disconnect();
    }, []);
    // flow-root: the space around what is in it counts too.
    return <div ref={inner} className='flow-root'>{children}</div>;
}

export function draw(block: Block, page: (block: Block) => ReactNode): ReactNode {
    const inside = own.includes(block.kind) ? <Own block={block} /> : page(block);
    return kinds[block.kind].auto && !(block.kind === 'stage' && block.h) ? <Fit>{inside}</Fit> : inside;
}

/** A page made of blocks. The owner puts them where they like; see Edit.tsx. */
export default function Board({ name, page }: { name: BoardName; page: (block: Block) => ReactNode }) {
    const blocks = blocksOf(useContent().boards, name);
    const edit = arranger.use();
    const plain = (
        <div className='roost-board' data-board={name}>
            {blocks.map((block) => (
                <div key={block.id} className='roost-cell' data-id={block.id} data-span={spanOf(block)} data-kind={block.kind} style={sizeOf(block)}>
                    {draw(block, page)}
                </div>
            ))}
        </div>
    );

    return <div className='@container'>{edit?.blocks ? <Suspense fallback={plain}><Edit name={name} blocks={blocks} page={page} edit={edit} /></Suspense> : plain}</div>;
}

/** A page the panel or an extension draws: one block, with the owner's own ones around it. Without any it is only the page. */
export function PageBoard({ children }: { children: ReactNode }) {
    const { pathname } = usePanelLocation();
    const { boards } = useContent();
    const edit = arranger.use();
    const name = pageOf(pathname);
    // The same around the page with blocks and without, so what was changed on it stays changed when one is added.
    const inside = <div className='roost-inside contents'>{children}</div>;
    // These two are made of blocks themselves.
    if (name === 'home' || name === 'server' || (!boards[name]?.length && !edit?.blocks)) return inside;
    return (
        <div className='roost-around page-width'>
            <Board name={name} page={() => inside} />
        </div>
    );
}
