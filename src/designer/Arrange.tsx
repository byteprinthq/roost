import { useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button, Input, NamedIcon, TextArea, cn } from '@pterodactyl/sdk';
import { blocksOf, fresh, groupOf, kinds, limits, own, shows, type Block, type Kind } from '../board/blocks';
import { goodUrl } from '../content';
import { board, picked } from '../shell/state';
import { Choices, Heading, Slide } from './Controls';
import IconPicker from './IconPicker';
import PicturePick from './Pictures';
import { Scenes } from './Worlds';
import type { Work } from './work';
import { t } from '../lang';

/** Every zone this browser knows. */
const zones: readonly string[] = Intl.supportedValuesOf?.('timeZone') ?? [];

/** What you can put on the page, and everything about the block you picked. */
export default function Arrange({ lists, edit, go, title }: Pick<Work, 'lists' | 'edit'> & { /** The page in the preview, in words. */ title: string; go: (path: string) => void }) {
    const page = board.use();
    const id = picked.use();
    const { boards } = lists;
    const blocks = page ? blocksOf(boards, page) : [];
    const one = blocks.find((block) => block.id === id);
    useEffect(() => () => picked.set(null), []);

    if (!page)
        return (
            <div className='space-y-3 text-sm'>
                <p>{t('Nothing can be added to this page. Open another one, for example the list of servers.')}</p>
                <Button size='small' onClick={() => go('/')}>
                    {t('List of servers')}
                </Button>
            </div>
        );
    const set = (next: readonly Block[]) => edit({ boards: { ...boards, [page]: next } });
    const put = (part: Partial<Block>) => set(blocks.map((block) => (block.id === id ? { ...block, ...part } : block)));
    const add = (kind: Kind) => {
        const block = fresh(kind, page);
        // Own blocks come to the top, where you see them at once.
        set(own.includes(kind) ? [block, ...blocks] : [...blocks, block]);
        picked.set(block.id);
    };
    const left = (Object.keys(kinds) as Kind[]).filter((kind) => kind !== 'page' && (kinds[kind].on as readonly string[]).includes(groupOf(page)) && (own.includes(kind) || !blocks.some((block) => block.kind === kind)));
    const tall = one && (!kinds[one.kind].auto || one.kind === 'stage');
    const wrong = one?.url && !goodUrl(one.url);

    return (
        <>
            <h3 className='font-bold'>{title}</h3>
            <p className='text-xs text-muted-foreground'>{t('Hold a block and put it where you like. Its lower corner makes it larger or smaller, the X removes it.')}</p>
            <Heading>{t('Add to the page')}</Heading>
            <div className='grid grid-cols-3 gap-x-2 gap-y-2.5'>
                {left.map((kind) => (
                    <button key={kind} type='button' disabled={blocks.length >= limits.blocks} onClick={() => add(kind)} className='roost-key min-h-16 flex-col px-1.5 text-xs'>
                        <NamedIcon name={kinds[kind].icon} size={20} aria-hidden />
                        {t(kinds[kind].name)}
                    </button>
                ))}
            </div>
            {one && (
                <div key={one.id} className='roost-enter space-y-4 border-t border-border pt-3'>
                    <h3 className='font-bold'>{t(kinds[one.kind].name)}</h3>
                    <Slide label={t('Width')} value={one.w} min={limits.w[0]} max={limits.w[1]} shown={t('{{part}} of {{all}}', { part: one.w, all: 12 })} onChange={(w) => put({ w })} />
                    {tall && <Slide label={t('Height')} value={one.h || 22} min={limits.h[0]} max={limits.h[1]} shown={one.h ? `${one.h}` : t('By itself')} onChange={(h) => put({ h })} />}
                    {own.includes(one.kind) && one.kind !== 'space' && (
                        <Input aria-label={t('Words on it')} placeholder={t('Title')} maxLength={80} value={one.title ?? ''} onChange={(event) => put({ title: event.currentTarget.value || null })} />
                    )}
                    {one.kind === 'text' && (
                        <>
                            <TextArea aria-label={t('Text')} rows={5} maxLength={2000} value={one.text ?? ''} onChange={(event) => put({ text: event.currentTarget.value || null })} />
                            <p className='text-xs text-muted-foreground'>{t('**bold**, *italic*, [name](https://address) and lists with a dash.')}</p>
                        </>
                    )}
                    {one.kind === 'picture' && (
                        <>
                            <PicturePick label={t('Your picture')} value={one.picture ?? null} onChange={(picture) => put({ picture })} />
                            <p className='text-sm'>{t('Or a world')}</p>
                            <Scenes label={t('World')} value={one.picture ? null : (one.scene ?? 'fjord')} onChange={(scene) => put({ scene, picture: null })} />
                        </>
                    )}
                    {one.kind === 'number' && <Choices label={t('Shows')} value={one.shows ?? 'cpu'} options={Object.fromEntries(Object.entries(shows).filter(([, { on }]) => on.includes(groupOf(page))).map(([key, { name }]) => [key, name]))} onChange={(next) => put({ shows: next })} />}
                    {one.kind === 'clock' && (
                        <>
                            <Choices label={t('Shows')} value={one.shows ?? 'time'} options={{ time: t('Time'), date: t('Day'), both: t('Both') }} onChange={(next) => put({ shows: next })} />
                            <label className='block text-sm'>
                                <span className='mb-1.5 block'>{t('Time of')}</span>
                                <select value={one.zone ?? ''} onChange={(event) => put({ zone: event.currentTarget.value || null })} className='roost-select w-full'>
                                    <option value=''>{t('Whoever looks at it')}</option>
                                    {zones.map((zone) => (
                                        <option key={zone} value={zone}>
                                            {zone.replaceAll('_', ' ')}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </>
                    )}
                    {(one.kind === 'link' || one.kind === 'text' || one.kind === 'number') && <IconPicker wide none label={t(kinds[one.kind].name)} value={one.icon ?? null} onChange={(icon) => put({ icon })} />}
                    {(one.kind === 'link' || one.kind === 'picture') && (
                        <>
                            <Input aria-label={t('Leads to')} placeholder={t('Leads to: https://example.com or /account')} maxLength={500} value={one.url ?? ''} $hasError={Boolean(wrong)} onChange={(event) => put({ url: event.currentTarget.value.trim() || null })} />
                            {wrong && <p className='text-xs text-destructive'>{t('Start with https://, mailto: or / for a page of this panel.')}</p>}
                        </>
                    )}
                </div>
            )}
            <Button size='small' color='grey' disabled={!boards[page]?.length} onClick={() => set([])} className={cn('mt-2')}>
                <RotateCcw className='size-4' aria-hidden />{' '}{t('As it was at the start')}
            </Button>
        </>
    );
}
