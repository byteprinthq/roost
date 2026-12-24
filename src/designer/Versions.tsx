import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button, Input, cn, http, toast } from '@pterodactyl/sdk';
import type { Values } from '../look';
import { why } from './why';
import { shared } from '../shell/shared';
import { Heading } from './Controls';
import { plainOf, readLists, type Lists, type Work } from './work';
import { t, tongue } from '../lang';

interface Version {
    readonly id: string;
    /** Null for one the studio kept by itself when somebody saved. */
    readonly name: string | null;
    readonly by: string;
    readonly at: string;
}
const URL = '/api/admin/extensions/roost/versions';
const all = shared<readonly Version[] | null>(null);

/** Keeps a design on the panel. Without a name it is an earlier save, which makes room for newer ones. */
export async function keepVersion(name: string | null, values: Values, lists: Lists): Promise<boolean> {
    try {
        const { data } = await http.post(URL, { name, settings: plainOf(values), content: lists });
        all.set(data.versions);
        return true;
    } catch (cause) {
        toast.error(why(cause));
        return false;
    }
}

const when = new Intl.DateTimeFormat(tongue, { dateStyle: 'medium', timeStyle: 'short' });
const small = 'roost-press flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-[color,scale] hover:text-foreground';

/** Designs the owner kept, and how the panel looked at the last saves. */
export default function Versions({ values, lists, open }: { values: Values } & Pick<Work, 'lists' | 'open'>) {
    const versions = all.use();
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [naming, setNaming] = useState<{ id: string; name: string } | null>(null);
    const [failed, setFailed] = useState<string | null>(null);
    useEffect(() => {
        if (!all.get()) http.get(URL).then(({ data }) => all.set(data.versions), (cause: unknown) => setFailed(why(cause)));
    }, []);
    const change = (ask: Promise<{ data: { versions: Version[] } }>) => ask.then(({ data }) => all.set(data.versions), (cause: unknown) => void toast.error(why(cause)));
    const load = async ({ id }: Version) => {
        try {
            const { data } = await http.get(`${URL}/${id}`);
            open(data.settings as Values, readLists(data.content));
        } catch (cause) {
            toast.error(why(cause));
        }
    };
    const keep = async () => {
        setBusy(true);
        if (await keepVersion(name.trim(), values, lists)) setName('');
        setBusy(false);
    };
    const mine = versions?.filter((one) => one.name !== null) ?? [];
    const saves = versions?.filter((one) => one.name === null) ?? [];
    const time = (one: Version) => `${when.format(new Date(one.at))}, ${one.by}`;

    return (
        <section aria-label={t('Your designs')} className='space-y-2 border-b border-border pb-4'>
            <Heading>{t('Your designs')}</Heading>
            <form
                className='flex gap-2'
                onSubmit={(event) => {
                    event.preventDefault();
                    if (name.trim()) void keep();
                }}
            >
                <Input aria-label={t('Name for this design')} placeholder={t('Name for this design')} maxLength={60} value={name} onChange={(event) => setName(event.currentTarget.value)} />
                <Button size='small' type='submit' className='shrink-0 whitespace-nowrap' isLoading={busy} disabled={busy || !name.trim()}>
                    {t('Keep')}
                </Button>
            </form>
            {failed && <p className='text-sm text-destructive'>{failed}</p>}
            {versions && !mine.length && <p className='text-xs text-muted-foreground'>{t('Give what you see now a name, and you can come back to it at any time.')}</p>}
            <ul>
                {mine.map((one) => (
                    <li key={one.id} className='roost-enter flex items-center'>
                        {naming?.id === one.id ? (
                            <form
                                className='flex-1 py-1'
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    if (naming.name.trim()) void change(http.patch(`${URL}/${one.id}`, { name: naming.name.trim() }));
                                    setNaming(null);
                                }}
                            >
                                <Input aria-label={t('New name')} autoFocus maxLength={60} value={naming.name} onChange={(event) => setNaming({ id: one.id, name: event.currentTarget.value })} onKeyDown={(event) => event.key === 'Escape' && (event.stopPropagation(), setNaming(null))} />
                            </form>
                        ) : (
                            <button type='button' title={t('Open this design')} onClick={() => void load(one)} className='roost-press min-w-0 flex-1 cursor-pointer py-1.5 text-start text-sm transition-[scale]'>
                                <span className='block truncate font-medium'>{one.name}</span>
                                <span className='block truncate text-xs text-muted-foreground tabular-nums'>{time(one)}</span>
                            </button>
                        )}
                        <button type='button' aria-label={t('Rename {{name}}', { name: one.name ?? '' })} title={t('Rename')} onClick={() => setNaming({ id: one.id, name: one.name ?? '' })} className={small}>
                            <Pencil className='size-4' aria-hidden />
                        </button>
                        <Delete label={one.name ?? ''} act={() => void change(http.delete(`${URL}/${one.id}`))} />
                    </li>
                ))}
            </ul>
            {saves.length > 0 && (
                <details className='text-sm'>
                    <summary className='cursor-pointer py-1 text-muted-foreground hover:text-foreground'>{t('Earlier saves')}</summary>
                    <ul className='roost-enter'>
                        {saves.map((one, at) => (
                            <li key={one.id}>
                                <button type='button' onClick={() => void load(one)} className='roost-press w-full cursor-pointer truncate py-1.5 text-start tabular-nums transition-[scale] hover:text-accent'>
                                    {time(one)}
                                    {at === 0 && <span className='text-muted-foreground'>{' '}{t('(the last one)')}</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </section>
    );
}

/** A kept design cannot be brought back, so the first press only asks. */
function Delete({ label, act }: { label: string; act: () => void }) {
    const [sure, setSure] = useState(false);
    useEffect(() => {
        if (!sure) return;
        const timer = setTimeout(() => setSure(false), 3000);
        return () => clearTimeout(timer);
    }, [sure]);
    return (
        <button type='button' aria-label={sure ? t('Really delete {{name}}', { name: label }) : t('Delete {{name}}', { name: label })} title={sure ? undefined : 'Delete'} onClick={() => (sure ? act() : setSure(true))} className={cn(small, sure && 'w-auto px-2 text-xs font-medium text-destructive hover:text-destructive')}>
            {sure ? 'Delete?' : <Trash2 className='size-4' aria-hidden />}
        </button>
    );
}
