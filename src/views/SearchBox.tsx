import { lazy, Suspense, useEffect } from 'react';
import { Search } from 'lucide-react';
import { useShortcut } from '@pterodactyl/sdk';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { search } from '../shell/state';
import { t } from '../lang';

const load = () => import('../search/Finder');
const Finder = lazy(load);

/** The search entry in the menu. It opens with a press, "/", Ctrl and K, and the panel's own Ctrl and "/". */
export default function SearchBox({ model }: ViewProps<'app.search'>) {
    const { show, open } = model;
    const { aria, label } = useShortcut('mod+k', show, { when: !open });
    useEffect(() => {
        search.set(show);
        return () => search.set(null);
    }, [show]);

    return (
        <>
            <button type='button' onClick={show} onPointerEnter={() => void load()} onFocus={() => void load()} aria-keyshortcuts={`${aria} ${model.shortcut.aria}`} className='roost-item'>
                <Search className='size-4.5 shrink-0' aria-hidden />
                <span className='roost-name min-w-0 flex-1 truncate'>{t('Search')}</span>
                <span className='roost-title text-xs text-muted-foreground max-lg:hidden'><bdi>{label}</bdi></span>
            </button>
            {open && (
                <Suspense>
                    <Finder model={model} />
                </Suspense>
            )}
        </>
    );
}
