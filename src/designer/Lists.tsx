import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { Button, Input, Switch, TextArea } from '@pterodactyl/sdk';
import { arranged, goodPicture, goodUrl, type Alert, type Link } from '../content';
import type { Menus } from './bridge';
import { Choices, Heading } from './Controls';
import IconPicker from './IconPicker';
import type { Lists, Work } from './work';
import { t } from '../lang';

export const replace = <T,>(list: readonly T[], at: number, part: Partial<T>) => list.map((one, index) => (index === at ? { ...one, ...part } : one));

/** One entry of a list: its fields, and buttons to move it or take it out. */
export function Entry<T>({ list, at, name, set, children }: { list: readonly T[]; at: number; name: string; set: (list: T[]) => void; children: ReactNode }) {
    const move = (to: number) => {
        const next = [...list];
        next.splice(to, 0, ...next.splice(at, 1));
        set(next);
    };

    return (
        <li className='space-y-3 rounded-lg border border-border p-3'>
            <div className='flex items-center gap-1'>
                <span className='min-w-0 flex-1 truncate text-sm font-medium'>{name}</span>
                <button type='button' aria-label={t('Move up')} disabled={at === 0} onClick={() => move(at - 1)} className={small}>
                    <ArrowUp className='size-4' aria-hidden />
                </button>
                <button type='button' aria-label={t('Move down')} disabled={at === list.length - 1} onClick={() => move(at + 1)} className={small}>
                    <ArrowDown className='size-4' aria-hidden />
                </button>
                <button type='button' aria-label={t('Remove {{name}}', { name })} onClick={() => set(list.filter((_, index) => index !== at))} className={small}>
                    <Trash2 className='size-4' aria-hidden />
                </button>
            </div>
            {children}
        </li>
    );
}
const small = 'roost-press flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-[color,scale] hover:text-foreground disabled:cursor-default disabled:opacity-40';

/** A time in the fields of this browser, and as the panel keeps it. */
const local = (time: string | null) => {
    if (!time) return '';
    const date = new Date(time);
    return Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const stored = (time: string) => (time ? new Date(time).toISOString() : null);

export function AlertsEditor({ lists, edit }: Pick<Work, 'lists' | 'edit'>) {
    const { alerts } = lists;
    const set = (next: Alert[]) => edit({ alerts: next });
    const add = () => set([...alerts, { id: crypto.getRandomValues(new Uint32Array(2)).reduce((text, one) => text + one.toString(36), '').slice(0, 12), kind: 'info', title: t('News'), text: '', place: 'everywhere', closable: true, from: null, until: null }]);

    return (
        <>
            <p className='text-xs text-muted-foreground'>{t('In the text: **bold**, *italic*, `code`, [name](https://address) and lists with a dash.')}</p>
            <ul className='space-y-3'>
                {alerts.map((alert, at) => {
                    const put = (part: Partial<Alert>) => set(replace(alerts, at, part));
                    return (
                        <Entry key={alert.id} list={alerts} at={at} name={alert.title || t('Alert')} set={set}>
                            <Input aria-label={t('Title')} placeholder={t('Title')} maxLength={120} value={alert.title ?? ''} onChange={(event) => put({ title: event.currentTarget.value })} />
                            <TextArea aria-label={t('Text')} placeholder={t('Text')} rows={3} maxLength={2000} value={alert.text ?? ''} onChange={(event) => put({ text: event.currentTarget.value })} />
                            <Choices label={t('Kind')} value={alert.kind} options={{ info: t('News'), success: t('Good'), warning: t('Careful'), danger: t('Urgent') }} onChange={(kind) => put({ kind: kind as Alert['kind'] })} />
                            <Choices label={t('Where')} value={alert.place} options={{ everywhere: t('Every page'), servers: t('Server list'), signin: t('Sign-in') }} onChange={(place) => put({ place: place as Alert['place'] })} />
                            {alert.place === 'signin' && <p className='text-xs text-muted-foreground'>{t('Anybody can read this one without signing in.')}</p>}
                            <div className='grid grid-cols-2 gap-2 text-xs text-muted-foreground'>
                                <label className='space-y-1'>
                                    {t('From')}
                                    <Input type='datetime-local' className='text-xs' value={local(alert.from)} onChange={(event) => put({ from: stored(event.currentTarget.value) })} />
                                </label>
                                <label className='space-y-1'>
                                    {t('Until')}
                                    <Input type='datetime-local' className='text-xs' value={local(alert.until)} onChange={(event) => put({ until: stored(event.currentTarget.value) })} />
                                </label>
                            </div>
                            <Switch checked={alert.closable} onChange={(closable) => put({ closable })} label={t('People can close it')} controlPosition='end' />
                        </Entry>
                    );
                })}
            </ul>
            <Button size='small' color='grey' disabled={alerts.length >= 20} onClick={add}>
                <Plus className='size-4' aria-hidden />{' '}{t('Alert')}
            </Button>
        </>
    );
}

export function LinksEditor({ lists, edit }: Pick<Work, 'lists' | 'edit'>) {
    const { links } = lists;
    const set = (next: Link[]) => edit({ links: next });

    return (
        <>
            <p className='text-xs text-muted-foreground'>{t('Your support, status page, shop or community.')}</p>
            <ul className='space-y-3'>
                {links.map((link, at) => {
                    const put = (part: Partial<Link>) => set(replace(links, at, part));
                    const wrong = link.url !== '' && !goodUrl(link.url);
                    return (
                        <Entry key={at} list={links} at={at} name={link.label || t('Link')} set={set}>
                            <div className='flex gap-2'>
                                <IconPicker none label={link.label || 'the link'} value={link.icon} onChange={(icon) => put({ icon })} />
                                <Input aria-label={t('Name')} placeholder={t('Name')} maxLength={40} value={link.label} onChange={(event) => put({ label: event.currentTarget.value })} />
                            </div>
                            <Input aria-label={t('Address')} placeholder='https://example.com' maxLength={500} value={link.url} aria-invalid={wrong || undefined} $hasError={wrong} onChange={(event) => put({ url: event.currentTarget.value.trim() })} />
                            {wrong && <p className='text-xs text-destructive'>{t('Start with https://, mailto: or / for a page of this panel.')}</p>}
                            <Choices label={t('Where')} value={link.place} options={{ menu: t('Menu'), top: t('Above the page'), signin: t('Sign-in') }} onChange={(place) => put({ place: place as Link['place'] })} />
                        </Entry>
                    );
                })}
            </ul>
            <Button size='small' color='grey' disabled={links.length >= 12} onClick={() => set([...links, { label: '', url: '', icon: 'life-buoy', place: 'menu' }])}>
                <Plus className='size-4' aria-hidden />{' '}{t('Link')}
            </Button>
        </>
    );
}

/** Why the lists cannot be saved yet, or null. */
export function unfinished({ alerts, links, worlds, boards, folders }: Lists): string | null {
    if (Object.values(boards).some((blocks) => blocks.some((one) => (one.url && !goodUrl(one.url)) || (one.picture && !goodPicture(one.picture)) || (one.kind === 'link' && (!one.url || !one.title))))) return t('A block on a page still needs its name, or a whole address.');
    if (worlds.some((rule) => !rule.match.trim() || (rule.picture && !goodPicture(rule.picture)))) return t('A rule for worlds still needs its word, or a whole address.');
    if (folders.some((one) => !one.name.trim() || !one.match.trim())) return t('A folder still needs its name or its words.');
    if (links.some((link) => !link.label.trim() || !goodUrl(link.url))) return t('A link still needs a name or an address.');
    return alerts.some((alert) => !alert.title?.trim() && !alert.text?.trim()) ? t('An alert is still empty.') : null;
}

/** The menus of the page in the preview: order, icon, and what is left out. Open a server there to change its own. */
export function EntriesEditor({ menus, lists, edit }: Pick<Work, 'lists' | 'edit'> & { menus: Menus }) {
    const { icons, order, hidden } = lists;
    const groups = [...(menus.area ? [{ ...menus.area, title: { server: t('Menu of a server'), account: t('Account'), admin: t('Administration') }[menus.area.area] ?? '' }] : []), { area: 'main', title: t('Main menu'), items: menus.main }];
    const setIcon = (key: string, icon: string | null) => {
        const { [key]: _, ...rest } = icons;
        edit({ icons: icon ? { ...rest, [key]: icon } : rest });
    };

    return (
        <>
            <p className='text-xs text-muted-foreground'>{t('Pull the entries in the preview to another place, or use the arrows here. The eye leaves one out; its page stays.')} {t('While you arrange, all stand in one list, and your order stays one, unless you choose Always in groups.')}</p>
            {groups.map(({ area, title, items }) => {
                const list = arranged(items, order[area]);
                const move = (at: number, to: number) => {
                    const ids = list.map((one) => one.id);
                    ids.splice(to, 0, ...ids.splice(at, 1));
                    edit({ order: { ...order, [area]: ids } });
                };
                return (
                    <div key={area} className='space-y-1.5'>
                        <Heading>{title}</Heading>
                        {list.map(({ id, label, icon }, at) => {
                            const key = `${area}:${id}`;
                            const away = hidden.includes(key);
                            const Eyes = away ? EyeOff : Eye;
                            return (
                                <div key={id} className='flex items-center gap-1 text-sm'>
                                    <IconPicker none label={label} value={icons[key] ?? icon} onChange={(next) => setIcon(key, next)} />
                                    <span className={`min-w-0 flex-1 truncate ps-2 ${away ? 'text-muted-foreground line-through' : ''}`}>{label}</span>
                                    <button type='button' aria-label={t('Move {{name}} up', { name: label })} disabled={at === 0} onClick={() => move(at, at - 1)} className={small}>
                                        <ArrowUp className='size-4' aria-hidden />
                                    </button>
                                    <button type='button' aria-label={t('Move {{name}} down', { name: label })} disabled={at === list.length - 1} onClick={() => move(at, at + 1)} className={small}>
                                        <ArrowDown className='size-4' aria-hidden />
                                    </button>
                                    <button type='button' aria-label={t('Show {{name}}', { name: label })} aria-pressed={!away} onClick={() => edit({ hidden: away ? hidden.filter((one) => one !== key) : [...hidden, key] })} className={small}>
                                        <Eyes className='size-4' aria-hidden />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                );
            })}
        </>
    );
}
