import { useId, useRef, useState, type ReactNode } from 'react';
import { ImageUp, Trash2 } from 'lucide-react';
import { Button, Input, Switch, cn, toast } from '@pterodactyl/sdk';
import { fits, settings, type Value, type Values } from '../look';
import { sendPicture } from './work';
import { t } from '../lang';

export function Heading({ children }: { children: ReactNode }) {
    return <h3 className='pt-2 text-sm font-bold'>{children}</h3>;
}

/** A few choices beside each other. The chosen one has a frame. */
export function Choices({ label, value, options, onChange }: { label: string; value: string; options: Readonly<Record<string, string>>; onChange: (value: string) => void }) {
    const name = useId();

    return (
        <fieldset>
            <legend className='mb-1.5 text-sm'>{t(label)}</legend>
            <div className='flex flex-wrap gap-1.5'>
                {Object.entries(options).map(([key, title]) => (
                    <label
                        key={key}
                        className={cn(
                            'roost-press cursor-pointer rounded-lg border-2 px-3 py-1.5 text-sm transition-[border-color,color,scale] has-focus-visible:ring-2 has-focus-visible:ring-ring',
                            key === value ? 'border-ring text-foreground' : 'border-border text-muted-foreground hover:text-foreground'
                        )}
                    >
                        <input type='radio' name={name} value={key} checked={key === value} onChange={() => onChange(key)} className='sr-only' />
                        {t(options[seen(key)] ?? title)}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

const spots = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];
/** The page turns round for people who read from the right: what is saved as left stands on the right there. */
const across: Record<string, string> = { left: 'right', right: 'left', tl: 'tr', tr: 'tl', ml: 'mr', mr: 'ml', bl: 'br', br: 'bl' };
const seen = (key: string) => (document.documentElement.dir === 'rtl' ? (across[key] ?? key) : key);

/** A number to pull, with room for a button beside its value. */
export function Slide({ label, value, min, max, step = 1, shown, onChange, children }: { label: string; value: number; min: number; max: number; step?: number; shown: string; onChange: (value: number) => void; children?: ReactNode }) {
    const id = useId();
    return (
        <div className='text-sm'>
            <span className='flex min-h-6 items-center gap-1.5'>
                <label htmlFor={id} className='min-w-0 flex-1 truncate'>
                    {t(label)}
                </label>
                <span className='text-muted-foreground tabular-nums'>{shown}</span>
                {children}
            </span>
            <input id={id} type='range' min={min} max={max} step={step} value={value} onChange={(event) => onChange(event.currentTarget.valueAsNumber)} className='roost-slide mt-1.5 w-full' />
        </div>
    );
}

/** Nine places drawn as they lie on the page, and what else there is beside them. `turned` for a place on the page; a place in a picture is the same for everybody. */
export function Places({ label, value, options, onChange, turned }: { turned?: boolean; label: string; value: string; options: Readonly<Record<string, string>>; onChange: (value: string) => void }) {
    const others = Object.keys(options).filter((key) => !spots.includes(key));
    const box = (on: boolean) => cn('roost-press cursor-pointer border-2 transition-[border-color,background-color,scale]', on ? 'border-ring' : 'border-border hover:border-muted-foreground');

    return (
        <div role='group' aria-label={t(label)}>
            <p className='mb-1.5 text-sm'>{t(label)}</p>
            <div className='flex items-start gap-3'>
                <div dir='ltr' className='grid w-40 shrink-0 grid-cols-3 gap-1'>
                    {spots.map((spot) => [spot, turned ? seen(spot) : spot]).map(([spot, key]) => (
                        <button key={key} type='button' aria-label={t(options[spot])} title={t(options[spot])} aria-pressed={key === value} onClick={() => onChange(key)} className={cn(box(key === value), 'h-8 rounded-md bg-popover')} />
                    ))}
                </div>
                <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                    {others.map((key) => (
                        <button key={key} type='button' aria-pressed={key === value} onClick={() => onChange(key)} className={cn(box(key === value), 'rounded-lg px-2.5 py-1.5 text-start text-sm', key !== value && 'text-muted-foreground')}>
                            {t(options[key])}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
    const [typed, setTyped] = useState<string | null>(null);
    // The browser's picker only takes six digits.
    const plain = /^#[0-9a-f]{6}/i.exec(value)?.[0] ?? `#${[...value.slice(1, 4)].map((one) => one + one).join('')}`;

    return (
        <div className='flex items-center gap-2'>
            <span className='min-w-0 flex-1 truncate text-sm'>{t(label)}</span>
            <Input
                aria-label={t('{{name}}, as text', { name: t(label) })}
                className='w-24! font-mono text-xs'
                value={typed ?? (/^#\w{6}00$/.test(value) ? t('None') : value)}
                maxLength={9}
                spellCheck={false}
                onChange={(event) => {
                    const next = event.currentTarget.value.trim();
                    setTyped(next);
                    if (fits({ type: 'color', label: '', tab: '' }, next)) onChange(next.toLowerCase());
                }}
                onBlur={() => setTyped(null)}
            />
            <input type='color' aria-label={t(label)} value={plain} style={/^#\w{6}00$/.test(value) ? { opacity: 0.25 } : undefined} onChange={(event) => onChange(event.currentTarget.value)} className='roost-color h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-border' />
        </div>
    );
}

function Picture({ name, label, value }: { name: string; label: string; value: string | null }) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const send = async (file: File | null) => {
        setBusy(true);
        const wrong = await sendPicture(name, file);
        setBusy(false);
        if (wrong) toast.error(wrong);
        else toast.success(file ? t('The picture is on the panel now.') : t('The picture is gone.'));
    };

    return (
        <div>
            <p className='mb-1.5 text-sm'>{t(label)}</p>
            <div className='flex items-center gap-2'>
                {value && <img src={value} alt='' className='h-9 max-w-24 rounded-sm object-contain' />}
                <input
                    ref={input}
                    type='file'
                    accept='image/png,image/jpeg,image/gif,image/webp,image/avif,image/svg+xml'
                    className='hidden'
                    onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = '';
                        if (file) void send(file);
                    }}
                />
                <Button size='small' color='grey' isLoading={busy} disabled={busy} onClick={() => input.current?.click()}>
                    <ImageUp className='size-4' aria-hidden /> {value ? t('Another') : t('Choose')}
                </Button>
                {value && (
                    <Button size='small' color='grey' disabled={busy} aria-label={t('Remove {{name}}', { name: t(label) })} onClick={() => void send(null)}>
                        <Trash2 className='size-4' aria-hidden />
                    </Button>
                )}
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>{t('Everybody sees a picture as soon as you choose it.')}</p>
        </div>
    );
}

/** The right control for a setting, as php/settings.json describes it. */
export function Control({ name, values, change, label: other }: { name: string; values: Values; change: (values: Values) => void; label?: string }) {
    const id = useId();
    const { type, help, options, min, max, step, unit = '', maxLength } = settings[name];
    const label = t(other ?? settings[name].label);
    const value = values[name];
    const set = (next: Value) => change({ [name]: next });
    const hint = help && <p className='mt-1 text-xs text-muted-foreground'>{t(help)}</p>;

    if (type === 'color') return <Color label={label} value={String(value)} onChange={set} />;
    if (type === 'image') return <Picture name={name} label={label} value={value ? String(value) : null} />;
    if (type === 'toggle') return <Switch checked={value === true} onChange={set} label={label} controlPosition='end' />;
    if (type === 'select') {
        if (options?.tl) return <Places turned label={label} value={String(value)} options={options} onChange={set} />;
        return (
            <div>
                <Choices label={label} value={String(value)} options={options ?? {}} onChange={set} />
                {hint}
            </div>
        );
    }
    if (type === 'number') {
        return (
            <div>
                <label htmlFor={id} className='flex justify-between text-sm'>
                    {label}
                    <span className='text-muted-foreground tabular-nums'>
                        {String(value)}
                        {unit}
                    </span>
                </label>
                <input id={id} type='range' min={min} max={max} step={step} value={Number(value)} onChange={(event) => set(event.currentTarget.valueAsNumber)} className='roost-slide mt-2 w-full' />
                {hint}
            </div>
        );
    }
    return (
        <div>
            <label htmlFor={id} className='mb-1.5 block text-sm'>
                {label}
            </label>
            <Input id={id} value={String(value ?? '')} maxLength={maxLength} onChange={(event) => set(event.currentTarget.value)} />
            {hint}
        </div>
    );
}
