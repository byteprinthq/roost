import { useEffect } from 'react';
import { PageContentBlock } from '@pterodactyl/sdk';
import { preview } from '../look';
import { designer } from '../shell/state';
import { t } from '../lang';

/** Admin, Loupe: the studio lies over the whole panel while this page is open. */
export default function Page() {
    useEffect(() => {
        if (preview) return;
        designer.set(true);
        return () => designer.set(false);
    }, []);

    return <PageContentBlock title={t('Loupe')}>{preview && <p>{t('This is the page you are on.')}</p>}</PageContentBlock>;
}
