import { useEffect, useRef } from 'react';
import { usePanelLocation } from '@pterodactyl/sdk';
import { still } from '../shell/glide';
import { areaItems, type Area } from './entries';
import { inRow, used, useRow, useUsed, useStars } from './used';
import { openOf, type One } from './useMenu';

/** Writes down which page was opened, for the row in the menu and for the search. Draws nothing. */
export default function Remember({ area }: { area: Area }) {
    const pathname = usePanelLocation().pathname.replace(/(.)\/+$/, '$1');
    const [all, setAll] = useUsed();
    const [row, setRow] = useRow();
    const [stars] = useStars();
    const open = openOf(pathname, areaItems(area) as readonly One[]);
    // The first page of an area is always near, so it does not count.
    const now = open && open.id !== 'index' ? `${area.kind}:${open.id}` : null;
    const server = area.kind === 'server' ? `at:${area.identifier}` : null;
    useEffect(() => {
        if (!now && !server) return;
        const next = [server, now].reduce<readonly string[]>((list, one) => (one ? used(list, one) : list), all);
        if (next.join() !== all.join()) setAll(next);
        if (now && server && !stars.includes(now)) setRow(inRow(row, all, now));
    }, [now, server]);
    return null;
}

/** A new page comes in softly, and can be used from the first moment. Draws nothing. */
export function Fade() {
    const { pathname } = usePanelLocation();
    const last = useRef(pathname);
    useEffect(() => {
        if (last.current === pathname) return;
        last.current = pathname;
        if (!still()) document.getElementById('main')?.animate({ opacity: [0.4, 1] }, { duration: 120, easing: 'ease-out' });
    }, [pathname]);
    return null;
}
