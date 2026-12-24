// Ejected from the classic theme of @pterodactyl/sdk 2.0.0 (views/server/files/FileManagerList.tsx).
import { FolderOpen } from 'lucide-react';
import { cn, Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Spinner } from '@pterodactyl/sdk';
import type { FileManagerEntry, ViewProps } from '@pterodactyl/sdk/theme';
import { FileRow, RowActionsProvider } from './FileRows';
import { FileTile } from './FileTile';
import { useFilesAs } from './filesAs';
import { t } from '../../../lang';

const entryKey = ({ kind, name }: FileManagerEntry) => `${kind === 'directory' ? 'dir' : 'file'}_${name}`;

export default function FileManagerList({ model, className }: ViewProps<'server.files.manager.list'>) {
    const [as] = useFilesAs();
    if (model.loading) {
        return <Spinner size='large' centered />;
    }

    if (!model.entries.length) {
        return (
            <Empty className={cn('border', className)}>
                <EmptyHeader>
                    <EmptyMedia variant='icon'>
                        <FolderOpen />
                    </EmptyMedia>
                    <EmptyTitle>{t('This folder is empty')}</EmptyTitle>
                    <EmptyDescription>
                        {model.permissions.create
                            ? t('Upload files or create a new file or folder to get started.')
                            : t('There are no files in this folder.')}
                    </EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    const selected = new Set(model.selection);

    return (
        <div className={className}>
            {model.truncated && (
                <div className='rounded-sm bg-warning mb-px p-3'>
                    <p className='text-warning-foreground text-sm text-center'>
                        {t('This directory is too large to display in the browser, limiting output to first 250 files.')}
                    </p>
                </div>
            )}
            <RowActionsProvider model={model}>
                <div className={as === 'grid' ? 'grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3' : undefined}>
                    {model.entries.map((entry) => {
                        const Entry = as === 'grid' ? FileTile : FileRow;
                        return <Entry key={entryKey(entry)} entry={entry} selected={selected.has(entry.name)} />;
                    })}
                </div>
            </RowActionsProvider>
        </div>
    );
}
