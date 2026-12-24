import { useRef, useState } from 'react';
import { ChevronRight, Trash2, Upload } from 'lucide-react';
import { Button, cn } from '@pterodactyl/sdk';
import { files } from '../drawn';
import { settings, type Values } from '../look';
import { fonts, slotOf, stack } from '../type';
import { Control, Heading } from './Controls';
import { bring, dropFile } from './owned';
import type { Work } from './work';
import { t } from '../lang';

const faces: Record<string, string> = { same: 'inherit', text: 'inherit', usual: 'ui-monospace, monospace', mono: 'ui-monospace, monospace', system: 'system-ui', outfit: "'Outfit'", slanted: "'Montserrat'" };

/** A font by its name, written in itself. The browser only fetches the ones somebody looks at. */
export function FontPick({ label, value, options, onChange }: { label: string; value: string; options: Readonly<Record<string, string>>; onChange: (value: string) => void }) {
    const [open, setOpen] = useState(false);
    const own = files.use().font;
    const face = (id: string) => ({ fontFamily: fonts[id] ? stack(id) : faces[id], fontStyle: fonts[id]?.slanted || id === 'slanted' ? 'italic' : undefined });
    const nameOf = (id: string) => own[slotOf(id) ?? '']?.name ?? t(options[id] ?? 'As it is');
    // Places for own fonts show once there is one in them.
    const list = Object.keys(options).filter((id) => slotOf(id) === null || own[slotOf(id)!]);
    return (
        <div>
            <p className='mb-1.5 text-sm'>{label}</p>
            <button type='button' aria-expanded={open} aria-label={`${label}: ${nameOf(value)}`} onClick={() => setOpen(!open)} className='roost-press flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-start transition-[border-color,scale] hover:border-muted-foreground'>
                <span className='min-w-0 flex-1 truncate text-lg leading-tight' style={face(value)}>
                    {nameOf(value)}
                </span>
                <ChevronRight className={cn('size-4 text-muted-foreground transition-transform', open ? 'rotate-90' : 'rtl:-scale-x-100')} aria-hidden />
            </button>
            {open && (
                <div role='group' aria-label={label} className='roost-enter mt-1.5 max-h-72 overflow-y-auto rounded-lg border border-border p-1'>
                    {list.map((id) => (
                        <button key={id} type='button' aria-pressed={id === value} onClick={() => onChange(id)} style={face(id)} className='roost-press block min-h-10 w-full cursor-pointer truncate rounded-md border-2 border-transparent px-2.5 text-start text-lg leading-tight transition-[background-color,border-color,scale] hover:bg-popover aria-pressed:border-ring'>
                            {nameOf(id)}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/** Fonts for text, headlines, numbers and the console, own ones too, and how they are set. */
export default function Type({ values, change }: { values: Values } & Pick<Work, 'change'>) {
    const own = files.use().font;
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const pick = (name: string) => <FontPick label={t(settings[name].label)} value={String(values[name])} options={settings[name].options ?? {}} onChange={(id) => change({ [name]: id })} />;
    const set = (...names: string[]) => names.map((name) => <Control key={name} name={name} values={values} change={change} />);
    const head = String(values.headline === 'same' ? values.font : values.headline);
    const add = async (file: File) => {
        setBusy(true);
        await bring('font', file);
        setBusy(false);
    };

    return (
        <>
            {pick('font')}
            {set('textWeight', 'textLine', 'textSpacing')}
            <div className='space-y-4 border-t border-border pt-4'>
                {pick('headline')}
                {set('headSize', 'headWeight')}
                {(fonts[head]?.wide || slotOf(head)) && set('headWidth')}
                {set('headSpacing', 'headCase')}
            </div>
            <div className='space-y-4 border-t border-border pt-4'>
                {pick('numberFont')}
                {pick('consoleFont')}
            </div>
            <div className='space-y-2 border-t border-border pt-2'>
                <Heading>{t('Your fonts')}</Heading>
                {Object.entries(own).map(([number, file]) => (
                    <div key={number} className='flex items-center gap-2'>
                        <span className='min-w-0 flex-1 truncate text-lg' style={{ fontFamily: stack(`own${Number(number)}`) }}>
                            {file.name}
                        </span>
                        <Button size='small' color='grey' aria-label={t('Delete {{name}} from the panel', { name: file.name })} onClick={() => void dropFile('font', number)}>
                            <Trash2 className='size-4' aria-hidden />
                        </Button>
                    </div>
                ))}
                <input
                    ref={input}
                    type='file'
                    accept='.woff2,font/woff2'
                    className='hidden'
                    onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = '';
                        if (file) void add(file);
                    }}
                />
                <Button size='small' color='grey' isLoading={busy} disabled={busy || Object.keys(own).length >= 4} onClick={() => input.current?.click()}>
                    <Upload className='size-4' aria-hidden />{' '}{t('Bring a font')}
                </Button>
                <p className='text-xs text-muted-foreground'>{t('A WOFF2 file up to 2 MB, four at most. Choose it above afterwards. Its licence must allow you to use it on a website.')}</p>
            </div>
        </>
    );
}
