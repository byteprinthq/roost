import { soon } from '../../../ahead';
import { memo } from 'react';
import { File, FileArchive, FileCode, FileImage, FileSymlink, FileText, Folder, MoreHorizontal, type LucideIcon } from 'lucide-react';
import { Checkbox, ContextDropdownMenu, DropdownMenu, PanelLink, bytesToString, cn } from '@pterodactyl/sdk';
import type { FileManagerEntry } from '@pterodactyl/sdk/theme';
import { EntryItems, useRowActions } from './FileRows';
import { t } from '../../../lang';

function iconFor({ kind, name, mimetype }: FileManagerEntry): LucideIcon {
    if (kind === 'directory') return Folder;
    if (kind === 'archive') return FileArchive;
    if (kind === 'symlink') return FileSymlink;
    if (mimetype.startsWith('image/')) return FileImage;
    if (/\.(?:ya?ml|json5?|properties|toml|conf|cfg|ini|js|ts|lua|py|php|sh|java|xml|html|css)$/i.test(name)) return FileCode;
    return /\.(?:txt|log|md)$/i.test(name) ? FileText : File;
}

/** One file as a tile. It can do all a row can: open, choose, and the menu on the right mouse button. */
export const FileTile = memo(({ entry, selected }: { entry: FileManagerEntry; selected: boolean }) => {
    const { toggle } = useRowActions();
    const Icon = iconFor(entry);
    const items = <EntryItems entry={entry} />;
    const body = (
        <>
            <Icon className={cn('size-9', entry.kind === 'directory' ? 'text-accent' : 'text-muted-foreground')} aria-hidden />
            <span dir='auto' className='line-clamp-2 max-w-full text-sm wrap-anywhere text-foreground'>{entry.name}</span>
            <span className='text-xs text-muted-foreground'>{entry.kind === 'directory' ? t('Folder') : <bdi>{bytesToString(entry.size)}</bdi>}</span>
        </>
    );
    const shape = 'flex h-full flex-col items-center gap-1.5 px-3 pt-7 pb-4 text-center no-underline';

    return (
        <ContextDropdownMenu className={cn('roost-box roost-lift relative min-w-0', selected && 'border-accent')} menuClassName='w-64' items={items}>
            <div className='absolute start-3 top-3 z-10'>
                <Checkbox name='selectedFiles' value={entry.name} aria-label={t('Select {{name}}', { name: entry.name })} checked={selected} onChange={(checked) => toggle(entry.name, checked)} />
            </div>
            {entry.destination ? (
                <PanelLink {...soon} aria-label={entry.name} destination={entry.destination} className={shape}>
                    {body}
                </PanelLink>
            ) : (
                <div className={shape}>{body}</div>
            )}
            <DropdownMenu
                className='w-64'
                triggerClassName='absolute end-1.5 top-1.5 z-10 flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground'
                triggerContent={
                    <>
                        <MoreHorizontal className='size-4' aria-hidden />
                        <span className='sr-only'>{t('Options for {{name}}', { name: entry.name })}</span>
                    </>
                }
            >
                {items}
            </DropdownMenu>
        </ContextDropdownMenu>
    );
});
