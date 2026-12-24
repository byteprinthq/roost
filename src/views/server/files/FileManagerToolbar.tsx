// Ejected from the classic theme of @pterodactyl/sdk 2.0.0 (views/server/files/FileManagerToolbar.tsx).
import { Checkbox, cn, ErrorBoundary, NewButton, PanelLink } from '@pterodactyl/sdk';
import { Slot, type ViewProps } from '@pterodactyl/sdk/theme';
import { LayoutGrid, List } from 'lucide-react';
import Breadcrumbs from './Breadcrumbs';
import { useFilesAs } from './filesAs';
import { NewDirectoryButton } from './FileDialogs';
import { UploadButton, UploadStatus } from './Uploads';
import { t } from '../../../lang';

const managerActionsClass = [
    'grid grid-cols-2 sm:grid-cols-3 w-full gap-4 mb-4',
    'md:flex md:flex-1 md:justify-end md:mb-0',
    '[&_button]:w-full [&_button:first-child]:col-span-2 sm:[&_button:first-child]:col-span-1 md:[&_button]:w-auto',
].join(' ');

export default function FileManagerToolbar({ model, className }: ViewProps<'server.files.manager.toolbar'>) {
    const { entries, selection } = model;
    const [as, setAs] = useFilesAs();
    const Other = as === 'grid' ? List : LayoutGrid;

    return (
        <ErrorBoundary>
            <div className={cn('flex flex-wrap-reverse md:flex-nowrap mb-4', className)}>
                <Breadcrumbs crumbs={model.breadcrumbs}>
                    <Checkbox
                        className='mx-4'
                        aria-label={t('Select all files')}
                        checked={entries.length > 0 && selection.length === entries.length}
                        indeterminate={selection.length > 0 && selection.length < entries.length}
                        onChange={(checked) => model.actions.select(checked ? entries.map((entry) => entry.name) : [])}
                    />
                </Breadcrumbs>
                <button
                    type='button'
                    aria-label={as === 'grid' ? t('Show as a list') : t('Show as a grid')}
                    title={as === 'grid' ? t('Show as a list') : t('Show as a grid')}
                    onClick={() => setAs(as === 'grid' ? 'list' : 'grid')}
                    className='roost-press mx-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-[color,scale] hover:text-foreground'
                >
                    <Other className='size-4.5' aria-hidden />
                </button>
                {model.permissions.create && (
                    <div className={managerActionsClass}>
                        <UploadStatus model={model} />
                        <NewDirectoryButton model={model} />
                        {model.permissions.update && <UploadButton model={model} />}
                        <PanelLink destination={model.newFileDestination}>
                            <NewButton>{t('New file')}</NewButton>
                        </PanelLink>
                    </div>
                )}
            </div>
            <Slot name='server.files.toolbar' data={model.slot} />
        </ErrorBoundary>
    );
}
