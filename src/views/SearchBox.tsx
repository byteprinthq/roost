import { useEffect } from 'react';
import { Search } from 'lucide-react';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { search } from '../shell/state';
import { t } from '../lang';

/** The search entry in the menu. The panel's own search window opens from it. */
export default function SearchBox({ model, Default }: ViewProps<'app.search'>) {
    const { show, shortcut } = model;
    useEffect(() => {
        search.set(show);
        return () => search.set(null);
    }, [show]);

    return (
        <>
            <button type='button' onClick={show} aria-keyshortcuts={shortcut.aria} className='roost-item'>
                <Search className='size-4.5 shrink-0' aria-hidden />
                <span className='roost-name min-w-0 flex-1 truncate'>{t('Search')}</span>
                <span className='roost-title text-xs text-muted-foreground max-lg:hidden'><bdi>{shortcut.label}</bdi></span>
            </button>
            {/* Hides the panel's button. Its window is drawn elsewhere on the page. */}
            <div className='hidden'>
                <Default />
            </div>
        </>
    );
}
