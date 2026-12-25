// Ejected from the classic theme of @pterodactyl/sdk 2.0.0 (views/server/files/Breadcrumbs.tsx).
import { soon } from '../../../ahead';
import { Fragment, type ReactNode } from 'react';
import { PanelLink } from '@pterodactyl/sdk';
import type { FileBreadcrumb } from '@pterodactyl/sdk/theme';
import { t } from '../../../lang';

const linkClass = 'px-1 text-foreground no-underline transition-colors duration-150 hover:text-accent';

interface Props {
    crumbs: readonly FileBreadcrumb[];
    /** The open file, after the crumbs. */
    file?: string | null;
    /** Shown before the path, in place of its indent. */
    children?: ReactNode;
}

export default function Breadcrumbs({ crumbs, file, children }: Props) {
    return (
        // A path reads the same way in every language.
        <div dir='ltr' className='flex grow-0 items-center text-sm text-muted-foreground overflow-x-hidden'>
            {children || <div className='w-12' />}/<span className='px-1 text-muted-foreground'>home</span>/
            {crumbs.map(({ name, path, destination }) =>
                destination ? (
                    <Fragment key={path}>
                        <PanelLink {...soon} destination={destination} className={linkClass}>
                            {name}
                        </PanelLink>
                        /
                    </Fragment>
                ) : (
                    <span key={path} className='px-1 text-muted-foreground'>
                        {name}
                    </span>
                )
            )}
            {file && <span className='px-1 text-muted-foreground'>{file}</span>}
        </div>
    );
}
