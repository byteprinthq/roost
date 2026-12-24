import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button, Dialog, Input, NamedIcon, Spinner, Switch, cn, loadIconNames } from '@pterodactyl/sdk';
import { files } from '../drawn';
import Icon from '../shell/Icon';
import { bring, dropFile, paintIcon } from './owned';
import { t } from '../lang';

const SHOWN = 120;
/** The icons by what they are for: words that are in their names. */
const groups: Readonly<Record<string, string>> = {
    Games: 'gamepad joystick dice dices sword swords shield trophy crown gem ghost skull target puzzle wand axe pickaxe bow bomb castle medal spade club diamond heart rocket',
    Servers: 'server database cpu memory hard terminal network ethernet cloud router container box boxes package monitor laptop microchip circuit cable plug power',
    Files: 'file files folder folders archive clipboard book library notebook scroll save download upload',
    People: 'user users contact person baby hand handshake speech smile laugh accessibility',
    Messages: 'mail message messages bell megaphone phone inbox send at radio podcast rss',
    Safety: 'lock key shield fingerprint eye scan badge siren bug',
    Nature: 'tree trees leaf flower mountain sun moon cloud snowflake flame droplet waves wind sprout clover shell earth star sparkles rainbow zap',
    Animals: 'cat dog bird fish rabbit squirrel turtle snail bug paw rat worm feather egg',
    Places: 'house home building castle tent map compass store factory warehouse school church landmark anchor ship plane car train truck bike flag globe',
    Tools: 'wrench hammer drill settings sliders cog ruler scissors paintbrush palette brush pen pencil construction bolt',
    Money: 'wallet coins banknote credit receipt shopping gift ticket tag percent piggy bitcoin euro dollar badge',
    Numbers: 'chart gauge activity timer clock calendar hourglass history trending signal percent hash calculator',
    Media: 'music image images camera video film play volume headphones mic tv disc',
    Food: 'pizza apple cake coffee beer wine cookie sandwich carrot cherry banana grape ice utensils soup egg candy',
    Arrows: 'arrow arrows chevron move corner undo redo refresh rotate',
};
const inGroup = Object.fromEntries(Object.entries(groups).map(([name, list]) => [name, new Set(list.split(' '))]));

/** Every icon the panel has, and the owner's own. "none" is no icon, null the usual one. */
export default function IconPicker({ label, value, onChange, none = false, wide = false }: { label: string; value: string | null; onChange: (icon: string | null) => void; /** Whether a part can be without one. */ none?: boolean; /** With words beside the icon. */ wide?: boolean }) {
    const [open, setOpen] = useState(false);
    const [names, setNames] = useState<readonly string[]>([]);
    const [word, setWord] = useState('');
    const [group, setGroup] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const own = files.use().icon;
    useEffect(() => {
        if (open && !names.length) void loadIconNames().then(setNames);
    }, [open, names.length]);
    const asked = word.trim().toLowerCase().replaceAll(' ', '-');
    const found = names.filter((name) => (asked ? name.includes(asked) : !group || name.split('-').some((part) => inGroup[group].has(part))));
    const choose = (icon: string | null) => {
        onChange(icon);
        setOpen(false);
    };
    const add = async (file: File) => {
        setBusy(true);
        const number = await bring('icon', file);
        setBusy(false);
        if (number) onChange(`own:${number}`);
    };
    const chosen = value?.startsWith('own:') ? value.slice(4) : null;
    const tile = 'roost-press flex aspect-square w-full cursor-pointer items-center justify-center rounded-lg border-2 border-transparent transition-[background-color,border-color,scale] hover:bg-popover aria-pressed:border-ring';

    return (
        <>
            <button
                type='button'
                aria-label={t('Icon of {{name}}', { name: label })}
                onClick={() => setOpen(true)}
                className={cn('roost-press flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border text-sm transition-[border-color,scale] hover:border-muted-foreground', wide ? 'px-3' : 'w-9')}
            >
                {value && value !== 'none' ? <Icon name={value} /> : !wide && <span className='text-xs text-muted-foreground'>{t('None')}</span>}
                {wide && (value === 'none' ? t('No icon') : t('Change icon'))}
            </button>
            <Dialog open={open} onClose={() => setOpen(false)} title={t('Icon of {{name}}', { name: label })}>
                <Input aria-label={t('Search icons')} placeholder={t('Search, for example: folder')} value={word} onChange={(event) => setWord(event.currentTarget.value)} autoFocus />
                <div role='group' aria-label={t('Kinds of icons')} className='mt-3 flex flex-wrap gap-x-3 gap-y-1'>
                    {[t('All'), ...Object.keys(groups)].map((name) => {
                        const on = !asked && (group ?? t('All')) === name;
                        return (
                            <button key={name} type='button' aria-pressed={on} onClick={() => (setGroup(name === 'All' ? null : name), setWord(''))} className={cn('roost-press cursor-pointer border-b-2 py-0.5 text-sm transition-[color,border-color,scale]', on ? 'border-ring' : 'border-transparent text-muted-foreground hover:text-foreground')}>
                                {name}
                            </button>
                        );
                    })}
                </div>
                <div className='mt-3 grid max-h-64 grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1 overflow-y-auto'>
                    {found.slice(0, SHOWN).map((name) => (
                        <button key={name} type='button' title={name.replaceAll('-', ' ')} aria-label={name.replaceAll('-', ' ')} aria-pressed={name === value} onClick={() => choose(name)} className={tile}>
                            <NamedIcon name={name} size={20} aria-hidden />
                        </button>
                    ))}
                    {!names.length && <Spinner />}
                </div>
                {names.length > 0 && <p className='mt-2 text-xs text-muted-foreground'>{found.length === 0 ? t('No icon has this name.') : found.length > SHOWN ? t('{{part}} of {{all}}. Search to find others.', { part: SHOWN, all: found.length }) : t('{{count}} icons', { count: found.length }, '{{count}} icon')}</p>}
                <h3 className='mt-4 text-sm font-bold'>{t('Your own')}</h3>
                <div className='mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1'>
                    {Object.entries(own).map(([number, file]) => (
                        <button key={number} type='button' title={file.name} aria-label={file.name} aria-pressed={number === chosen} onClick={() => onChange(`own:${number}`)} className={tile}>
                            <Icon name={`own:${number}`} size={24} />
                        </button>
                    ))}
                    <button type='button' disabled={busy} aria-label={t('Bring an icon')} title={t('SVG, PNG or WebP, up to 512 KB')} onClick={() => input.current?.click()} className={cn(tile, 'border-dashed border-border text-muted-foreground hover:text-foreground')}>
                        {busy ? <Spinner size='small' /> : <ImagePlus className='size-5' aria-hidden />}
                    </button>
                </div>
                <input
                    ref={input}
                    type='file'
                    accept='image/svg+xml,image/png,image/webp,image/gif,image/jpeg,image/avif'
                    className='hidden'
                    onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = '';
                        if (file) void add(file);
                    }}
                />
                {chosen && own[chosen] && (
                    <div className='mt-3 flex items-center gap-3'>
                        <div className='flex-1'>
                            <Switch checked={own[chosen].paint !== false} onChange={(paint) => void paintIcon(chosen, paint)} label={t('In the colour of the words')} controlPosition='end' />
                        </div>
                        <Button size='small' color='grey' aria-label={t('Delete {{name}} from the panel', { name: own[chosen].name })} onClick={() => (onChange(null), void dropFile('icon', chosen))}>
                            <Trash2 className='size-4' aria-hidden />
                        </Button>
                    </div>
                )}
                <div className='mt-5 flex flex-wrap justify-end gap-2'>
                    {none && (
                        <Button size='small' color='grey' onClick={() => choose('none')}>
                            {t('No icon')}
                        </Button>
                    )}
                    <Button size='small' color='grey' onClick={() => choose(null)}>
                        {t('Usual icon')}
                    </Button>
                    <Button size='small' onClick={() => setOpen(false)}>
                        {t('Done')}
                    </Button>
                </div>
            </Dialog>
        </>
    );
}
