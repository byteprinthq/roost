// Ejected from the classic theme of @pterodactyl/sdk 2.0.0 (views/server/files/FileRows.tsx).
import { soon } from '../../../ahead';
import { createContext, memo, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
    Copy,
    CornerLeftUp,
    FileArchive,
    FileCode,
    FileDown,
    MoreHorizontal,
    PackageOpen,
    Pencil,
    Trash2,
} from 'lucide-react';
import {
    Checkbox,
    cn,
    ContextDropdownMenu,
    Dialog,
    DropdownMenu,
    DropdownMenuItem,
    Icon,
    PanelLink,
    SpinnerOverlay,
    type FileManagerSlotData,
} from '@pterodactyl/sdk';
import { Slot, View, type FileManagerEntry, type FileManagerModel } from '@pterodactyl/sdk/theme';
import { usePending } from '../usePending';
import { ChmodDialog, RenameDialog } from './FileDialogs';
import { t } from '../../../lang';

const fileRowClass =
    'flex items-center cursor-pointer bg-card border border-border rounded-lg mb-1 transition-colors text-sm no-underline hover:text-foreground hover:bg-popover';
const detailsClass = 'roost-file-line flex flex-1 items-center text-muted-foreground no-underline px-4 py-2 overflow-hidden truncate';

type RowDialog = 'rename' | 'move' | 'chmod' | 'delete';

interface RowActions {
    readonly permissions: FileManagerModel['permissions'];
    readonly open: (dialog: RowDialog, entry: FileManagerEntry) => void;
    readonly run: (action: Promise<void>) => void;
    readonly actions: FileManagerModel['actions'];
    readonly toggle: (name: string, selected: boolean) => void;
}

const RowActionsContext = createContext<RowActions | null>(null);
// Apart from the row actions, so a selection change re-renders no row.
const SlotContext = createContext<FileManagerSlotData | null>(null);

/** The extension Trash says so while it keeps what is deleted here; a warning that it is gone for good would be wrong then. */
const trashed = () => document.documentElement.dataset.trash === 'on';

export function useRowActions(): RowActions {
    const actions = use(RowActionsContext);

    if (!actions) {
        throw new Error(t('File rows render inside the file list.'));
    }

    return actions;
}

/** Renders the row dialogs once for every row below it. */
export function RowActionsProvider({ model, children }: { model: FileManagerModel; children: ReactNode }) {
    const [dialog, setDialog] = useState<RowDialog | null>(null);
    const [target, setTarget] = useState<FileManagerEntry | null>(null);
    const [pending, run] = usePending();
    const selection = useRef(model.selection);
    const { actions, permissions } = model;

    useEffect(() => {
        selection.current = model.selection;
    });

    const value = useMemo<RowActions>(
        () => ({
            permissions,
            actions,
            open: (next, entry) => {
                setTarget(entry);
                setDialog(next);
            },
            run,
            toggle: (name, selected) =>
                actions.select(
                    selected
                        ? [...selection.current.filter((file) => file !== name), name]
                        : selection.current.filter((file) => file !== name)
                ),
        }),
        [actions, permissions, run]
    );
    const close = () => setDialog(null);
    const name = target?.name ?? '';

    return (
        <RowActionsContext.Provider value={value}>
            <SlotContext.Provider value={model.slot}>
                {children}
                <Dialog.Confirm
                    open={dialog === 'delete'}
                    onClose={close}
                    title={target?.kind === 'directory' ? t('Delete folder') : t('Delete file')}
                    confirm={t('Delete')}
                    onConfirmed={() => {
                        close();
                        void actions.remove([name]).catch(() => {});
                    }}
                >
                    {!trashed() && t('Nobody can bring this back:')} <bdi className='font-bold text-foreground'>{name}</bdi>
                </Dialog.Confirm>
                {target && dialog === 'chmod' && (
                    <ChmodDialog
                        key={name}
                        model={model}
                        open
                        files={[{ file: name, mode: target.modeBits }]}
                        onClose={close}
                    />
                )}
                {target && (dialog === 'rename' || dialog === 'move') && (
                    <RenameDialog
                        key={`${dialog}:${name}`}
                        model={model}
                        open
                        files={[name]}
                        move={dialog === 'move'}
                        onClose={close}
                    />
                )}
                <SpinnerOverlay visible={pending} fixed size='large' />
            </SlotContext.Provider>
        </RowActionsContext.Provider>
    );
}

function ActionItems({ entry }: { entry: FileManagerEntry }) {
    const { permissions, actions, open, run } = useRowActions();
    const isFile = entry.kind !== 'directory';

    return (
        <>
            {permissions.update && (
                <>
                    <DropdownMenuItem
                        onClick={() => open('rename', entry)}
                        icon={Pencil}
                        description={t('Change item name')}
                    >
                        {t('Rename')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={() => open('move', entry)}
                        icon={CornerLeftUp}
                        description={t('Move to a path')}
                    >
                        {t('Move')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => open('chmod', entry)} icon={FileCode} description={t('Edit mode bits')}>
                        {t('Permissions')}
                    </DropdownMenuItem>
                </>
            )}
            {isFile && permissions.create && (
                <DropdownMenuItem
                    onClick={() => run(actions.copy(entry.name))}
                    icon={Copy}
                    description={t('Duplicate in place')}
                >
                    {t('Copy')}
                </DropdownMenuItem>
            )}
            {entry.extractable
                ? permissions.create &&
                  permissions.update && (
                      <DropdownMenuItem
                          onClick={() => run(actions.extract(entry.name))}
                          icon={PackageOpen}
                          description={t('Extract contents')}
                      >
                          {t('Unarchive')}
                      </DropdownMenuItem>
                  )
                : permissions.archive && (
                      <DropdownMenuItem
                          onClick={() => run(actions.archive([entry.name]))}
                          icon={FileArchive}
                          description={t('Compress item')}
                      >
                          {t('Archive')}
                      </DropdownMenuItem>
                  )}
            {isFile && (
                <DropdownMenuItem
                    onClick={() => run(actions.download(entry.name))}
                    icon={FileDown}
                    description={t('Save locally')}
                >
                    {t('Download')}
                </DropdownMenuItem>
            )}
            {permissions.delete && (
                <DropdownMenuItem
                    onClick={() => open('delete', entry)}
                    icon={Trash2}
                    danger
                    description={trashed() ? undefined : t('Permanently remove')}
                    className='mt-1 border-t border-border/70 pt-3'
                >
                    {t('Delete')}
                </DropdownMenuItem>
            )}
        </>
    );
}

function RowActionsSlot({ entry }: { entry: FileManagerEntry }) {
    const slot = use(SlotContext);

    return slot && <Slot name='server.files.rowActions' data={{ ...slot, file: entry.file }} />;
}

export function EntryItems({ entry }: { entry: FileManagerEntry }) {
    return (
        <>
            <ActionItems entry={entry} />
            <RowActionsSlot entry={entry} />
        </>
    );
}

function Clickable({ entry, children }: { entry: FileManagerEntry; children: ReactNode }) {
    if (!entry.destination) {
        return <div className={cn(detailsClass, 'cursor-default')}>{children}</div>;
    }

    return (
        <PanelLink {...soon} aria-label={entry.name} className={detailsClass} destination={entry.destination}>
            {children}
        </PanelLink>
    );
}

export const FileRow = memo(({ entry, selected }: { entry: FileManagerEntry; selected: boolean }) => {
    const { toggle } = useRowActions();
    const items = <EntryItems entry={entry} />;

    return (
        <ContextDropdownMenu className={fileRowClass} menuClassName='w-64' items={items}>
            <div className='flex-none px-4 py-2 absolute self-center z-30'>
                <Checkbox
                    name='selectedFiles'
                    value={entry.name}
                    aria-label={t('Select {{name}}', { name: entry.name })}
                    checked={selected}
                    onChange={(checked) => toggle(entry.name, checked)}
                />
            </div>
            <Clickable entry={entry}>
                <View name='server.files.details' file={entry.file} />
            </Clickable>
            <DropdownMenu
                className='w-64'
                triggerClassName='me-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
                triggerContent={
                    <>
                        <Icon icon={MoreHorizontal} className='h-4 w-4' />
                        <span className='sr-only'>{t('Open file options')}</span>
                    </>
                }
            >
                {items}
            </DropdownMenu>
        </ContextDropdownMenu>
    );
});
