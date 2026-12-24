import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Input, cn } from '@pterodactyl/sdk';
import type { WorldRule } from '../content';
import { settings, type Values } from '../look';
import { inks, type InkName } from '../palette';
import { scenes, type Scene } from '../world/draw';
import { World, type Mood } from '../world/World';
import { Choices, Control, Heading } from './Controls';
import { Entry, replace } from './Lists';
import PicturePick from './Pictures';
import type { Work } from './work';
import { t } from '../lang';

const all = Object.keys(scenes) as Scene[];
const big = (word: string) => word[0].toUpperCase() + word.slice(1);

export function Scenes({ label, value, onChange }: { label: string; value: Scene | null; onChange: (scene: Scene) => void }) {
    return (
        <div role='group' aria-label={label} className='grid grid-cols-5 gap-1.5'>
            {all.map((scene) => (
                <button
                    key={scene}
                    type='button'
                    aria-label={t(scenes[scene])}
                    title={t(scenes[scene])}
                    aria-pressed={scene === value}
                    onClick={() => onChange(scene)}
                    className={cn('roost-press h-11 cursor-pointer overflow-hidden rounded-md border-2 transition-[border-color,scale]', scene === value ? 'border-ring' : 'border-transparent hover:border-muted-foreground')}
                >
                    <World scene={scene} seed='sample' width={560} />
                </button>
            ))}
        </div>
    );
}

/** The colours of every world, and which server gets which. */
export default function Worlds({ values, lists, edit, change }: { values: Values } & Pick<Work, 'lists' | 'edit' | 'change'>) {
    const [scene, setScene] = useState<Scene>('blocks');
    const [mood, setMood] = useState<Mood>('day');
    const { worlds } = lists;
    const set = (next: WorldRule[]) => edit({ worlds: next });
    const mine = (Object.keys(inks) as InkName[]).map((ink) => `world${big(scene)}${big(ink)}`);

    return (
        <>
            <Heading>{t('Which server gets which world')}</Heading>
            <p className='text-xs text-muted-foreground'>{t('Roost finds the world by the game. Add a rule to decide yourself: a word from the name, the game or the id of a server.')}</p>
            <ul className='space-y-3'>
                {worlds.map((rule, at) => {
                    const put = (part: Partial<WorldRule>) => set(replace(worlds, at, part));
                    return (
                        <Entry key={at} list={worlds} at={at} name={rule.match || t('New rule')} set={set}>
                            <Input aria-label={t('Word to look for')} placeholder='minecraft' value={rule.match} maxLength={80} onChange={(event) => put({ match: event.currentTarget.value })} />
                            <Scenes label={t('World')} value={rule.scene} onChange={(next) => put({ scene: next })} />
                            <PicturePick label={t('Or your own picture')} value={rule.picture} onChange={(picture) => put({ picture })} />
                        </Entry>
                    );
                })}
            </ul>
            <Button size='small' color='grey' disabled={worlds.length >= 60} onClick={() => set([...worlds, { match: '', scene: 'blocks', picture: null }])}>
                <Plus className='size-4' aria-hidden />{' '}{t('Rule')}
            </Button>
            <Heading>{t('Colours of a world')}</Heading>
            <Scenes label={t('World to colour')} value={scene} onChange={setScene} />
            <div className='h-40 overflow-hidden rounded-lg'>
                <World scene={scene} seed='sample' mood={mood} width={760} />
            </div>
            <Choices label={t('Show it by')} value={mood} options={{ day: t('Day'), dawn: t('Dawn'), night: t('Night') }} onChange={(next) => setMood(next as Mood)} />
            {mine.map((name) => (
                <Control key={name} name={name} values={values} change={change} label={t(big(settings[name].label.split(', ')[1]))} />
            ))}
            <Heading>{t('All worlds')}</Heading>
        </>
    );
}
