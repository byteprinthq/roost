import type { Scene } from '../world/draw';
import { t, w } from '../lang';

type Group = 'home' | 'server' | 'inside' | 'else';
const every = ['home', 'server', 'inside', 'else'] as const;

/** What can stand on a page that is made of blocks. `auto` ones are as high as what is in them. */
export const kinds = {
    stage: { name: w('Chosen server, large'), icon: 'gamepad-2', auto: true, on: ['home'] },
    servers: { name: w('All servers'), icon: 'layout-grid', auto: true, on: ['home'] },
    cpu: { name: 'CPU', icon: 'cpu', auto: false, on: ['server'] },
    memory: { name: w('Memory'), icon: 'memory-stick', auto: false, on: ['server'] },
    disk: { name: w('Disk'), icon: 'hard-drive', auto: false, on: ['server'] },
    uptime: { name: w('Running for'), icon: 'timer', auto: false, on: ['server'] },
    traffic: { name: w('Traffic'), icon: 'arrow-down-up', auto: false, on: ['server'] },
    address: { name: w('Address'), icon: 'map-pin', auto: false, on: ['server'] },
    console: { name: w('Console'), icon: 'square-terminal', auto: false, on: ['server'] },
    graphs: { name: w('Graphs'), icon: 'chart-line', auto: true, on: ['server'] },
    picture: { name: w('Picture'), icon: 'image', auto: false, on: every },
    text: { name: w('Text'), icon: 'type', auto: true, on: every },
    link: { name: w('Button'), icon: 'link', auto: false, on: every },
    number: { name: w('Number'), icon: 'gauge', auto: false, on: ['home', 'server', 'inside'] },
    clock: { name: w('Clock'), icon: 'clock', auto: false, on: every },
    divider: { name: w('Line'), icon: 'minus', auto: false, on: every },
    space: { name: w('Space'), icon: 'move-vertical', auto: false, on: every },
    page: { name: w('The page itself'), icon: 'panels-top-left', auto: true, on: ['inside', 'else'] },
} as const satisfies Record<string, { name: string; icon: string; auto: boolean; on: readonly Group[] }>;
export type Kind = keyof typeof kinds;
/** A page by its name for rules: "home", "server", "server/files". The first two are made of blocks, any other one is a block itself. */
export type BoardName = string;
export const groupOf = (name: BoardName): Group => (name === 'home' || name === 'server' ? name : name.startsWith('server/') ? 'inside' : 'else');
/** These can stand on a page more than once: the owner fills them. */
export const own: readonly Kind[] = ['text', 'picture', 'link', 'number', 'clock', 'divider', 'space'];
/** What a number or a clock shows, and on which pages it is known. */
export const shows: Readonly<Record<string, { name: string; on: readonly Group[] }>> = {
    cpu: { name: 'CPU', on: ['home', 'server', 'inside'] },
    memory: { name: w('Memory'), on: ['home', 'server', 'inside'] },
    disk: { name: w('Disk'), on: ['home', 'server', 'inside'] },
    network: { name: w('Traffic'), on: ['server', 'inside'] },
    uptime: { name: w('Running for'), on: ['server', 'inside'] },
    servers: { name: w('Servers'), on: ['home'] },
    running: { name: w('Running servers'), on: ['home'] },
    time: { name: w('Time'), on: [] },
    date: { name: w('Day'), on: [] },
    both: { name: w('Time and day'), on: [] },
};

/** `w` is 2 to 12 columns, `h` is in rem with the gap below; 0 is as high as it needs. */
export interface Block {
    readonly id: string;
    readonly kind: Kind;
    readonly w: number;
    readonly h: number;
    readonly title?: string | null;
    readonly text?: string | null;
    readonly picture?: string | null;
    readonly scene?: Scene | null;
    readonly url?: string | null;
    readonly icon?: string | null;
    readonly shows?: string | null;
    /** Where the clock stands, "Europe/Vienna". Without one it shows the time of whoever looks. */
    readonly zone?: string | null;
}
export type Boards = Readonly<Record<string, readonly Block[]>> & { readonly home: readonly Block[]; readonly server: readonly Block[] };

export const block = (kind: Kind, w: number, h = 0, more: Partial<Block> = {}): Block => ({ id: `the${kind}`, kind, w, h, ...more });
/** A page nobody arranged. */
export const start: Boards = {
    home: [block('stage', 12), block('servers', 12)],
    server: [block('cpu', 2, 7), block('memory', 2, 7), block('disk', 2, 7), block('uptime', 2, 7), block('traffic', 2, 7), block('address', 2, 7), block('console', 12, 33), block('graphs', 12)],
};
/** The blocks of a page right now. */
export function blocksOf(boards: Boards, name: BoardName): readonly Block[] {
    const blocks = boards[name] ?? [];
    if (Object.hasOwn(start, name)) return blocks.length ? blocks : start[name];
    // The page itself is always there, whatever a file says.
    return blocks.some((one) => one.kind === 'page') ? blocks : [...blocks, block('page', 12)];
}
export const limits = { w: [2, 12], h: [4, 60], blocks: 24 } as const;
export const fresh = (kind: Kind, page: BoardName = 'home'): Block => {
    const id = own.includes(kind) ? Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 10).padEnd(4, '0') : `the${kind}`;
    const size: Partial<Record<Kind, [number, number]>> = { console: [12, 33], picture: [4, 14], text: [4, 0], link: [3, 7], number: [3, 7], clock: [3, 7], divider: [12, 4], space: [12, 4], stage: [12, 0], servers: [12, 0], graphs: [12, 0] };
    const [w, h] = size[kind] ?? [3, 7];
    return { id, kind, w, h, ...(kind === 'picture' ? { scene: 'fjord' as const } : {}), ...(kind === 'link' ? { title: t('Button'), url: '/account', icon: 'star' } : {}), ...(kind === 'text' ? { title: t('News'), text: t('Write something here.') } : {}), ...(kind === 'number' ? { shows: page === 'home' ? 'running' : 'cpu' } : {}), ...(kind === 'clock' ? { shows: 'time' } : {}) };
};
