import { useState } from 'react';
import { Shuffle } from 'lucide-react';
import { Button, cn } from '@pterodactyl/sdk';
import type { Values } from '../look';
import { colors, contrast, mix, names, oklch, presets, under, type Palette, type Recipe, type Scheme } from '../palette';
import { Choices, Control, Heading } from './Controls';
import { t } from '../lang';

export const keyOf = (scheme: Scheme, color: string) => scheme + color[0].toUpperCase() + color.slice(1);
export const valuesOf = (palette: Record<Scheme, Palette>): Values => Object.fromEntries((['dark', 'light'] as const).flatMap((scheme) => names.map((name) => [keyOf(scheme, name), palette[scheme][name]])));
const ready = presets.map((preset) => {
    const palette = mix(preset.recipe);
    return { ...preset, palette, values: valuesOf(palette) };
});
const groups = [...new Set(names.map((name) => colors[name][1]))];

/** A slider that shows the colours it goes through. */
function Slide({ label, value, max, step = 1, at, onChange }: { label: string; value: number; max: number; step?: number; at: (value: number) => string; onChange: (value: number) => void }) {
    return (
        <label className='block text-sm'>
            {label}
            <span className='relative mt-1.5 block'>
                <span className='pointer-events-none absolute inset-x-0 top-1/2 flex h-3 -translate-y-1/2 overflow-hidden rounded-sm' aria-hidden>
                    {Array.from({ length: 24 }, (_, index) => (
                        <span key={index} className='flex-1' style={{ background: at((index / 23) * max) }} />
                    ))}
                </span>
                <input type='range' min={0} max={max} step={step} value={value} onChange={(event) => onChange(event.currentTarget.valueAsNumber)} className='roost-slide relative block w-full' />
            </span>
        </label>
    );
}

/** A picture of a palette: a page with a tile on it. */
function Sample({ look }: { look: Palette }) {
    return (
        <span className='flex h-12 gap-1.5 p-1.5' style={{ background: look.background }} aria-hidden>
            <span className='w-3 rounded-[3px]' style={{ background: look.menu }} />
            <span className='flex flex-1 items-end gap-1 rounded-[4px] p-1.5' style={{ background: look.surface }}>
                <span className='h-2 flex-1 rounded-[2px]' style={{ background: look.text }} />
                <span className='size-3 rounded-[3px]' style={{ background: look.frame }} />
                <span className='h-3 w-5 rounded-[3px]' style={{ background: look.primary }} />
            </span>
        </span>
    );
}

export default function Colors({ values, change, scheme, setScheme }: { values: Values; change: (values: Values) => void; scheme: Scheme; setScheme: ((scheme: Scheme) => void) | null }) {
    const [recipe, setRecipe] = useState<Recipe>(presets[0].recipe);
    const color = (name: string) => String(values[keyOf(scheme, name)]);
    const hard = (['text', 'quiet', 'mark'] as const).flatMap((ink) => under.filter((on) => contrast(color(ink), color(on)) < 4.5).map((on) => t('{{text}} on {{behind}}', { text: t(colors[ink][0]), behind: t(colors[on][0]) })));
    const cook = (part: Partial<Recipe>) => {
        const next = { ...recipe, ...part };
        setRecipe(next);
        change(valuesOf(mix(next)));
    };
    const dice = () => {
        const base = Math.floor(Math.random() * 360);
        const main = (base + 90 + Math.floor(Math.random() * 180)) % 360;
        cook({ base, main, tint: 1 + Math.round(Math.random() * 40) / 10, frame: (main + 90 + Math.floor(Math.random() * 90)) % 360 });
    };
    const dark = scheme === 'dark';

    return (
        <>
            <Heading>{t('Palettes')}</Heading>
            <div className='grid grid-cols-2 gap-2.5'>
                {ready.map((preset) => {
                    const chosen = Object.entries(preset.values).every(([key, value]) => values[key] === value);
                    return (
                        <button
                            key={preset.id}
                            type='button'
                            aria-pressed={chosen}
                            onClick={() => {
                                setRecipe(preset.recipe);
                                change(preset.values);
                            }}
                            className={cn('roost-press cursor-pointer overflow-hidden rounded-lg border-2 text-start text-sm transition-[border-color,scale]', chosen ? 'border-ring' : 'border-border hover:border-muted-foreground')}
                        >
                            <Sample look={preset.palette[scheme]} />
                            <span className='block truncate px-2.5 py-1.5'>{preset.name}</span>
                        </button>
                    );
                })}
            </div>
            <Heading>{t('Mix your own')}</Heading>
            <Slide label={t('Surfaces')} value={recipe.base} max={360} at={(hue) => oklch(dark ? 0.4 : 0.86, 0.06, hue)} onChange={(base) => cook({ base })} />
            <Slide label={t('How much colour they have')} value={recipe.tint} max={8} step={0.1} at={(tint) => oklch(dark ? 0.4 : 0.86, tint / 100, recipe.base)} onChange={(tint) => cook({ tint })} />
            <Slide label={t('Buttons and marks')} value={recipe.main} max={360} at={(hue) => oklch(dark ? 0.79 : 0.56, 0.12, hue)} onChange={(main) => cook({ main })} />
            <Slide label={t('Frame')} value={recipe.frame} max={360} at={(hue) => oklch(dark ? 0.82 : 0.58, 0.115, hue)} onChange={(frame) => cook({ frame })} />
            <Button size='small' color='grey' onClick={dice}>
                <Shuffle className='size-4' aria-hidden />{' '}{t('Surprise me')}
            </Button>
            <p className='text-xs text-muted-foreground'>{t('Makes all colours of both looks, and keeps text readable.')}</p>
            {setScheme && (
                <div className='pt-2'>
                    <Choices label={t('One by one, for the')} value={scheme} options={{ dark: t('Dark look'), light: t('Light look') }} onChange={(next) => setScheme(next as Scheme)} />
                </div>
            )}
            {groups.map((group) => (
                <div key={group} className='space-y-2'>
                    <Heading>{t(group)}</Heading>
                    {names
                        .filter((name) => colors[name][1] === group)
                        .map((name) => (
                            <Control key={keyOf(scheme, name)} name={keyOf(scheme, name)} values={values} change={change} />
                        ))}
                </div>
            ))}
            {hard.length > 0 && (
                <p role='status' className='text-xs text-warning'>
                    {t('Hard to read: {{list}}.', { list: hard.join(', ') })}
                </p>
            )}
        </>
    );
}
