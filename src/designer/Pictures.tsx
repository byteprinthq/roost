import { useRef, useState } from 'react';
import { ImagePlus, Link2, X } from 'lucide-react';
import { Input, Spinner, cn, toast } from '@pterodactyl/sdk';
import { goodPicture } from '../content';
import { settings, useLook } from '../look';
import { sendPicture } from './work';
import { t } from '../lang';

const shots = Object.keys(settings).filter((name) => /^shot\d\d$/.test(name));

/** The owner's pictures: choose one, bring a new one, or write an address. Used wherever a picture can stand. */
export default function PicturePick({ label, value, onChange, own = false }: { /** Only pictures of the panel, no address. */ own?: boolean; label: string; value: string | null; onChange: (value: string | null) => void }) {
    const look = useLook(true);
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [typing, setTyping] = useState(value !== null && !value.startsWith('shot:'));
    const mine = shots.filter((name) => look[name]);
    const free = shots.find((name) => !look[name]);
    const add = async (file: File) => {
        if (!free) return;
        setBusy(true);
        const wrong = await sendPicture(free, file);
        setBusy(false);
        if (wrong) toast.error(wrong);
        else onChange(free.replace('shot', 'shot:'));
    };
    const drop = async (name: string) => {
        const wrong = await sendPicture(name, null);
        if (wrong) toast.error(wrong);
        else if (value === name.replace('shot', 'shot:')) onChange(null);
    };
    const tile = 'roost-press flex h-12 cursor-pointer items-center justify-center overflow-hidden rounded-md border-2 transition-[border-color,scale]';

    return (
        <div>
            <p className='mb-1.5 text-sm'>{label}</p>
            <div className='grid grid-cols-5 gap-1.5'>
                {mine.map((name) => {
                    const ref = name.replace('shot', 'shot:');
                    const chosen = value === ref;
                    return (
                        <span key={name} className='group relative'>
                            <button type='button' aria-label={t(settings[name].label)} aria-pressed={chosen} onClick={() => onChange(chosen ? null : ref)} className={cn(tile, 'w-full', chosen ? 'border-ring' : 'border-transparent hover:border-muted-foreground')}>
                                <img src={String(look[name])} alt='' className='size-full object-cover' />
                            </button>
                            <button type='button' aria-label={t('Delete {{name}} from the panel', { name: t(settings[name].label) })} title={t('Delete from the panel')} onClick={() => void drop(name)} className='roost-plate absolute end-0.5 top-0.5 cursor-pointer p-0.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100'>
                                <X className='size-3.5' aria-hidden />
                            </button>
                        </span>
                    );
                })}
                <button type='button' disabled={busy || !free} aria-label={t('Bring a picture')} title={free ? t('Bring a picture') : t('All 16 places are taken')} onClick={() => input.current?.click()} className={cn(tile, 'border-dashed border-border text-muted-foreground hover:text-foreground disabled:opacity-50')}>
                    {busy ? <Spinner size='small' /> : <ImagePlus className='size-5' aria-hidden />}
                </button>
                {!own && (
                    <button type='button' aria-label={t('Write an address')} title={t('Write an address')} aria-expanded={typing} onClick={() => setTyping(!typing)} className={cn(tile, 'border-dashed border-border text-muted-foreground hover:text-foreground')}>
                        <Link2 className='size-5' aria-hidden />
                    </button>
                )}
            </div>
            <input
                ref={input}
                type='file'
                accept='image/png,image/jpeg,image/gif,image/webp,image/avif'
                className='hidden'
                onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    if (file) void add(file);
                }}
            />
            {typing && !own && (
                <Input
                    aria-label={t('{{name}}, address', { name: t(label) })}
                    className='mt-2'
                    placeholder='https://example.com/picture.jpg'
                    value={value?.startsWith('shot:') ? '' : (value ?? '')}
                    maxLength={500}
                    $hasError={Boolean(value) && !goodPicture(value ?? '')}
                    onChange={(event) => onChange(event.currentTarget.value.trim() || null)}
                />
            )}
        </div>
    );
}
