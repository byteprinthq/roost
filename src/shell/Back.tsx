import { soon } from '../ahead';
import { useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PanelLink, usePanelLocation } from '@pterodactyl/sdk';
import { byteprint, english, entriesOf, installed, own, pathOf, type Area } from '../menu/entries';
import { t } from '../lang';

/** Pages below another that draw their own way back, or have the list they came from beside them. */
const has = ['/account/support/', '/account/support-inbox/', '/server/support/', '/server/files/', '/server/users/'];

/** One way back in one place, for every page whose address lies below another one's. Escape goes the same way. */
export default function Back({ area }: { area: Area }) {
    const link = useRef<HTMLAnchorElement>(null);
    const pathname = usePanelLocation().pathname.replace(/(.)\/+$/, '$1');
    const items = entriesOf(area.nav.items);
    const above = items.filter((item) => item.id !== 'index' && pathname.startsWith(`${pathOf(item)}/`)).sort((a, b) => pathOf(b).length - pathOf(a).length)[0];
    // The panel's own pages for one user, one node and so on have a way back of their own.
    const deep = above && !(area.kind === 'admin' && own.includes(above.id)) && !has.some((one) => pathname.replace(/^\/server\/[^/]+/, '/server').startsWith(one));
    const home = area.kind === 'admin' && !above ? items.find(byteprint) : undefined;
    const ofExtension = home && pathname !== pathOf(home) && installed().some(({ screens }) => screens?.some((one) => one.area === 'admin' && pathname === `/panel/${one.path}`));
    const to = deep ? above : ofExtension ? home : null;

    useEffect(() => {
        if (!to) return;
        const press = (event: KeyboardEvent) => {
            const at = event.target instanceof Element ? event.target : null;
            // Escape belongs to what is open and to who is typing.
            if (event.key !== 'Escape' || event.defaultPrevented || event.repeat || at?.closest('input, textarea, select, [contenteditable], [role=textbox], [role=dialog], [role=menu], [role=listbox], .cm-editor, .xterm') || document.querySelector('[role=dialog], [role=alertdialog], [role=menu], [role=listbox]')) return;
            link.current?.click();
        };
        addEventListener('keydown', press);
        return () => removeEventListener('keydown', press);
    }, [to?.id]);

    return to ? (
        <div className='page-width pt-4'>
            <PanelLink {...soon} ref={link} destination={to.from.destination} className='roost-back-to'>
                <ArrowLeft className='size-4 shrink-0 rtl:-scale-x-100' aria-hidden />
                <span className='truncate'>{t('Back to {{name}}', { name: byteprint(to) ? english(to.from) : t(to.label) })}</span>
            </PanelLink>
        </div>
    ) : null;
}
