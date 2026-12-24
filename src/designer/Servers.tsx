import { Plus } from 'lucide-react';
import { Button, Input, cn } from '@pterodactyl/sdk';
import type { Folder } from '../content';
import type { Look } from '../look';
import { Control, Heading } from './Controls';
import IconPicker from './IconPicker';
import { Entry, replace } from './Lists';
import type { Work } from './work';
import { t } from '../lang';

const line = (y: number, x = 4, w = 40, h = 5) => <rect key={`${x}${y}`} x={x} y={y} width={w} height={h} rx={1.5} />;
/** Each way to show servers, drawn small. */
const ways: readonly { id: string; name: string; set: Partial<Look>; draw: React.ReactNode }[] = [
    { id: 'tiles', name: t('Tiles'), set: { servers: 'tiles', card: 'under' }, draw: [4, 18, 32].flatMap((x) => [<rect key={x} x={x} y={5} width={12} height={12} rx={1.5} />, <rect key={`${x}b`} x={x} y={19} width={12} height={5} rx={1.5} opacity={0.45} />]) },
    { id: 'poster', name: t('Posters'), set: { servers: 'tiles', card: 'poster' }, draw: [4, 18, 32].flatMap((x) => [<rect key={x} x={x} y={4} width={12} height={24} rx={1.5} opacity={0.45} />, <rect key={`${x}b`} x={x + 1.5} y={21} width={9} height={5} rx={1} />]) },
    { id: 'rows', name: t('Wide rows'), set: { servers: 'rows' }, draw: [4, 13, 22].flatMap((y) => [<rect key={y} x={4} y={y} width={40} height={7} rx={1.5} opacity={0.35} />, <rect key={`${y}b`} x={4} y={y} width={12} height={7} rx={1.5} />]) },
    { id: 'split', name: t('One large'), set: { servers: 'split' }, draw: [<rect key='a' x={4} y={4} width={25} height={24} rx={2} />, ...[4, 10.5, 17, 23.5].map((y) => <rect key={y} x={32} y={y} width={12} height={4.5} rx={1.5} opacity={0.45} />)] },
    { id: 'table', name: t('Table'), set: { servers: 'table' }, draw: [line(4, 4, 40, 3), ...[10, 15, 20, 25].flatMap((y) => [<rect key={y} x={4} y={y} width={16} height={2.5} rx={1} opacity={0.6} />, <rect key={`${y}b`} x={26} y={y} width={7} height={2.5} rx={1} opacity={0.35} />, <rect key={`${y}c`} x={37} y={y} width={7} height={2.5} rx={1} opacity={0.35} />])] },
    { id: 'list', name: t('Short lines'), set: { servers: 'list' }, draw: [4, 12.5, 21].flatMap((y) => [4, 25].map((x) => <rect key={`${x}${y}`} x={x} y={y} width={19} height={6.5} rx={1.5} opacity={0.5} />)) },
];
const shown = ['showAddress', 'showCpu', 'showMemory', 'showDisk', 'showNetwork', 'showUptime', 'showNode', 'showDescription'];
const id = () => crypto.getRandomValues(new Uint32Array(2)).reduce((text, one) => text + one.toString(36), '').slice(0, 12);

/** How the list of servers looks. Only what counts for the chosen way is here. */
export default function Servers({ values, change, lists, edit }: { values: Look } & Pick<Work, 'change' | 'lists' | 'edit'>) {
    const { servers, card } = values;
    const now = servers === 'tiles' && card === 'poster' ? 'poster' : servers;
    const set = (...names: string[]) => names.map((name) => <Control key={name} name={name} values={values} change={change} />);
    const { folders } = lists;
    const put = (next: Folder[]) => edit({ folders: next });

    return (
        <>
            <div role='group' aria-label={t('Servers as')} className='grid grid-cols-3 gap-2'>
                {ways.map((way) => (
                    <button key={way.id} type='button' aria-pressed={now === way.id} onClick={() => change(way.set as Record<string, string>)} className={cn('roost-press cursor-pointer rounded-lg border-2 px-1 pt-1.5 pb-1 text-xs transition-[border-color,color,scale]', now === way.id ? 'border-ring' : 'border-border text-muted-foreground hover:text-foreground')}>
                        <svg viewBox='0 0 48 32' fill='currentColor' className='w-full' aria-hidden>
                            {way.draw}
                        </svg>
                        {way.name}
                    </button>
                ))}
            </div>
            {servers === 'tiles' && set('tileSize')}
            {(servers === 'tiles' || servers === 'list' || servers === 'split') && set('tileGap')}
            {servers === 'list' && set('listColumns')}
            {(servers === 'table' || servers === 'split') && set('rowPicture')}
            {servers !== 'split' && set('stage')}
            {(values.stage || servers === 'split') && set('stageHeight')}
            <Heading>{t('On each server')}</Heading>
            <div className='space-y-3'>{set(...shown)}</div>
            {set('meters', 'amounts')}
            <Heading>{t('Folders')}</Heading>
            {set('folders')}
            {values.folders === 'person' && <p className='text-xs text-muted-foreground'>{t('Above the list everybody finds a button to make folders. Nobody sees those of others.')}</p>}
            {values.folders === 'owner' && (
                <>
                    <p className='text-xs text-muted-foreground'>{t('A server lies in the first folder with one of its words in the name, description, game, image or machine of the server. Commas stand between words.')}</p>
                    <ul className='space-y-3'>
                        {folders.map((folder, at) => (
                            <Entry key={folder.id} list={folders} at={at} name={folder.name || t('Folder')} set={put}>
                                <div className='flex gap-2'>
                                    <IconPicker label={folder.name || 'the folder'} value={folder.icon ?? 'folder'} onChange={(icon) => put(replace(folders, at, { icon }))} />
                                    <Input aria-label={t('Name')} placeholder={t('Name')} maxLength={40} value={folder.name} onChange={(event) => put(replace(folders, at, { name: event.currentTarget.value }))} />
                                </div>
                                <Input aria-label={t('Words')} placeholder='minecraft, paper, survival' maxLength={300} value={folder.match} onChange={(event) => put(replace(folders, at, { match: event.currentTarget.value }))} />
                            </Entry>
                        ))}
                    </ul>
                    <Button size='small' color='grey' disabled={folders.length >= 30} onClick={() => put([...folders, { id: id(), name: '', icon: null, match: '' }])}>
                        <Plus className='size-4' aria-hidden />{' '}{t('Folder')}
                    </Button>
                </>
            )}
            <Heading>{t('Pages of a server')}</Heading>
            {set('head', 'headHeight')}
        </>
    );
}
