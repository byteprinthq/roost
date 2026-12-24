import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, FolderInput, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { Button, DropdownMenu, DropdownMenuItem, Input, cn, http, httpErrorToHuman, toast } from '@pterodactyl/sdk';
import type { ServerListItem } from '@pterodactyl/sdk/theme';
import { useContent } from '../../content';
import { useLook } from '../../look';
import Icon from '../../shell/Icon';
import { useKept } from '../../shell/kept';
import { shared } from '../../shell/shared';
import { useStates } from '../../shell/stateOf';
import { t } from '../../lang';

interface Mine {
    readonly id: string;
    readonly name: string;
    readonly icon?: string | null;
    readonly servers: readonly string[];
}
/** The folders of whoever is signed in. The panel keeps them with the account, so they are the same on every device. */
const mine = shared<readonly Mine[] | null>(null);
const URL = '/api/client/extensions/roost/folders';

function put(next: readonly Mine[]): void {
    const before = mine.get();
    mine.set(next);
    http.put(URL, { folders: next }).catch((cause: unknown) => {
        mine.set(before);
        toast.error(httpErrorToHuman(cause));
    });
}
const into = (folders: readonly Mine[], uuid: string, id: string | null) =>
    folders.map((one) => ({ ...one, servers: one.id === id ? [...one.servers.filter((other) => other !== uuid), uuid] : one.servers.filter((other) => other !== uuid) }));

export interface Section {
    readonly id: string;
    readonly name: string;
    readonly icon: string | null;
    readonly items: readonly ServerListItem[];
    readonly own?: Mine;
}

/** The servers of this page by folder, the ones in none last. Null when nobody uses folders. */
export function useSections(servers: readonly ServerListItem[]): Section[] | null {
    const { folders: how } = useLook();
    const { folders } = useContent();
    const own = mine.use();
    useEffect(() => {
        if (how !== 'person' || mine.get()) return;
        http.get(URL).then(
            ({ data }) => mine.set(data.folders as Mine[]),
            () => mine.set([])
        );
    }, [how]);
    if (how === 'none') return null;

    const taken = new Set<string>();
    const take = (fits: (item: ServerListItem) => boolean) => {
        const items = servers.filter((item) => !taken.has(item.uuid) && fits(item));
        items.forEach((item) => taken.add(item.uuid));
        return items;
    };
    const sections: Section[] =
        how === 'person'
            ? (own ?? []).map((one) => ({ id: one.id, name: one.name, icon: one.icon ?? 'folder', items: take((item) => one.servers.includes(item.uuid)), own: one }))
            : folders.map(({ id, name, icon, match }) => {
                  const words = match.toLowerCase().split(',').map((word) => word.trim()).filter(Boolean);
                  return { id, name, icon: icon ?? 'folder', items: take(({ server }) => {
                      const { name, description, egg_tags: tags, docker_image: image, uuid, identifier, node } = server.attributes;
                      const all = [name, description, tags?.join(' '), image, node, uuid, identifier].join(' ').toLowerCase();
                      return words.some((word) => all.includes(word));
                  }) };
              });
    if (!sections.length) return null;
    const rest = take(() => true);
    return [...sections.filter((one) => one.items.length > 0 || one.own), ...(rest.length ? [{ id: 'rest', name: sections.some((one) => one.items.length) ? t('Other servers') : t('All servers'), icon: null, items: rest }] : [])];
}

/** One folder with what is in it. Whether it is open, this browser remembers. */
export function Folder({ section, children }: { section: Section; children: ReactNode }) {
    const [shut, setShut] = useKept(`shut:${section.id}`);
    const [name, setName] = useState<string | null>(null);
    const wordOf = useStates();
    const { items, own } = section;
    const running = items.filter((item) => wordOf(item) === 'running').length;
    const rename = () => {
        if (own && name?.trim()) put((mine.get() ?? []).map((one) => (one.id === own.id ? { ...one, name: name.trim().slice(0, 40) } : one)));
        setName(null);
    };

    return (
        <section aria-label={section.name} className='roost-folder' data-id={section.id}>
            <div className='mb-3 flex min-h-10 items-center gap-2'>
                {name === null ? (
                    <h2 className='min-w-0 flex-1'>
                        <button type='button' aria-expanded={!shut} onClick={() => setShut(shut ? null : '1')} className='roost-press flex min-h-10 max-w-full cursor-pointer items-center gap-2.5 text-start text-lg font-bold transition-[scale]'>
                            <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', !shut ? 'rotate-90' : 'rtl:-scale-x-100')} aria-hidden />
                            <Icon name={section.icon} size={20} />
                            <span className='truncate'>{section.name}</span>
                            <span className='shrink-0 text-sm font-normal text-muted-foreground tabular-nums'><bdi>{running ? t('{{part}} of {{all}} running', { part: running, all: items.length }) : items.length}</bdi></span>
                        </button>
                    </h2>
                ) : (
                    <form
                        className='flex flex-1 gap-2'
                        onSubmit={(event) => {
                            event.preventDefault();
                            rename();
                        }}
                    >
                        <Input aria-label={t('Name of the folder')} className='max-w-72' value={name} maxLength={40} autoFocus onChange={(event) => setName(event.currentTarget.value)} onBlur={rename} onKeyDown={(event) => event.key === 'Escape' && setName(null)} />
                    </form>
                )}
                {own && name === null && (
                    <span className='flex'>
                        <button type='button' aria-label={t('Rename {{name}}', { name: section.name })} title={t('Rename')} onClick={() => setName(section.name)} className={tool}>
                            <Pencil className='size-4' aria-hidden />
                        </button>
                        <button type='button' aria-label={t('Remove the folder {{name}}. Its servers stay.', { name: section.name })} title={t('Remove the folder. Its servers stay.')} onClick={() => put((mine.get() ?? []).filter((one) => one.id !== own.id))} className={tool}>
                            <Trash2 className='size-4' aria-hidden />
                        </button>
                    </span>
                )}
            </div>
            {!shut && (items.length ? <div className='roost-enter'>{children}</div> : <p className='rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground'>{t('Nothing in it yet. Put a server here with the folder button on it.')}</p>)}
        </section>
    );
}
const tool = 'roost-press flex size-10 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-[color,scale] hover:text-foreground';

/** Makes a folder. Only where everybody has their own. */
export function NewFolder() {
    const { folders: how } = useLook();
    const own = mine.use();
    const [name, setName] = useState<string | null>(null);
    const button = useRef<HTMLButtonElement>(null);
    if (how !== 'person' || !own) return null;
    const make = () => {
        const id = crypto.getRandomValues(new Uint32Array(2)).reduce((text, one) => text + one.toString(36), '').slice(0, 12);
        if (name?.trim()) put([...own, { id, name: name.trim().slice(0, 40), servers: [] }]);
        setName(null);
    };
    if (name === null)
        return (
            <Button ref={button} size='small' color='grey' disabled={own.length >= 30} onClick={() => setName('')}>
                <FolderPlus className='size-4' aria-hidden />{' '}{t('Folder')}
            </Button>
        );
    return (
        <form
            className='flex gap-2'
            onSubmit={(event) => {
                event.preventDefault();
                make();
            }}
        >
            <Input aria-label={t('Name of the new folder')} placeholder={t('Name of the folder')} className='w-44!' value={name} maxLength={40} autoFocus onChange={(event) => setName(event.currentTarget.value)} onKeyDown={(event) => event.key === 'Escape' && setName(null)} />
            <Button size='small' type='submit' disabled={!name.trim()}>
                {t('Make')}
            </Button>
        </form>
    );
}

/** The button on a server that puts it into a folder. */
export function IntoFolder({ item, className }: { item: ServerListItem; className?: string }) {
    const { folders: how } = useLook();
    const own = mine.use();
    if (how !== 'person' || !own?.length) return null;
    const now = own.find((one) => one.servers.includes(item.uuid));
    return (
        <DropdownMenu
            triggerClassName={className ?? 'roost-key h-9 px-2.5'}
            triggerContent={
                <>
                    <FolderInput className='size-4' aria-hidden />
                    <span className='sr-only'>{t('Put {{name}} into a folder', { name: item.name })}</span>
                </>
            }
        >
            {own.map((one) => (
                <DropdownMenuItem key={one.id} checked={one === now} onClick={() => put(into(own, item.uuid, one === now ? null : one.id))}>
                    {one.name}
                </DropdownMenuItem>
            ))}
            {now && <DropdownMenuItem onClick={() => put(into(own, item.uuid, null))}>{t('In no folder')}</DropdownMenuItem>}
        </DropdownMenu>
    );
}
