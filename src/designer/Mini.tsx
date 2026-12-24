import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@pterodactyl/sdk';
import { start, type Block } from '../board/blocks';
import type { Palette } from '../palette';
import type { Values } from '../look';
import type { Scene } from '../world/draw';
import { stack } from '../type';
import { World } from '../world/World';
import { t } from '../lang';

/** The pages a design can be looked at on. */
export const views = { home: t('Servers'), server: t('A server'), signin: t('Sign-in') } as const;
export type ViewName = keyof typeof views;
export interface Sample {
    readonly name: string;
    readonly scene: Scene;
}

/** One rem of the real page. The picture is a page 90 rem wide, however large it is shown. */
const u = (rems: number) => `calc(var(--u) * ${rems})`;
const named: Record<string, string> = { slanted: 'montserrat', mono: 'spacemono' };
/** The letters of a headline, as the page draws them. */
const headOf = (look: Values): CSSProperties => {
    const id = String(look.headline === 'same' ? look.font : look.headline);
    return {
        ...(id === 'panel' || id === 'system' ? { fontFamily: 'system-ui' } : { fontFamily: stack(named[id] ?? id) }),
        fontStyle: id === 'slanted' ? 'italic' : undefined,
        fontWeight: Number(look.headWeight),
        fontStretch: `${look.headWidth}%`,
        letterSpacing: `calc(var(--u) * ${Number(look.headSpacing) / 16})`,
    };
};

/**
 * A small picture of the panel in a design, made of the same measures as the page itself: menu, tiles, blocks, edges,
 * corners and headlines are where and how large they really are. Only the small print is left out.
 */
export default function Mini({ look, colors: c, boards, servers, view, brand }: { look: Values; colors: Palette; boards: Readonly<Record<'home' | 'server', readonly Block[]>>; servers: readonly Sample[]; view: ViewName; brand: string }) {
    const at = (name: string) => Number(look[name]);
    const compact = look.density === 'compact' ? 0.86 : 1;
    const radius = at('corners');
    const edge = look.depth === 'keys' ? at('edge') / 16 : 0;
    const line = look.depth === 'flat' ? 'transparent' : c.line;
    const face = (round = 1.3, back = c.surface): CSSProperties => ({ background: back, borderRadius: u(radius * round), boxShadow: edge ? `0 ${u(edge)} 0 ${c.line}` : undefined, outline: edge ? undefined : `${u(0.09)} solid ${line}` });
    const head = headOf(look);
    const large = Number(look.headSize) / 100;
    const title = (text: string, size: number, more?: CSSProperties) => (
        <span className='block truncate font-bold' style={{ fontSize: u(size * (more?.fontStyle ? 1 : large)), lineHeight: 1.15, color: c.text, ...head, ...more }}>
            {text}
        </span>
    );
    const bar = (width: string, color: string, high = 0.5, round = 0.25) => <span className='block shrink-0' style={{ width, height: u(high), background: color, borderRadius: u(round) }} />;
    const key = (color: string, wide = 4.75, high = 4.25) => <span className='shrink-0' style={{ width: u(wide), height: u(high), ...face(1, color) }} />;
    const parts = [look.showCpu, look.showMemory, look.showDisk, look.showNetwork, look.showUptime].flatMap((on, index) => (on ? [[62, 38, 74, 45, 58][index]] : []));
    /** How full something is, in the way the design says it. */
    const meter = (part: number, high = 0.5) =>
        look.meters === 'none' ? (
            bar('70%', c.text, high)
        ) : look.meters === 'ring' ? (
            <svg viewBox='0 0 20 20' style={{ width: u(2.4), height: u(2.4) }}>
                <circle cx='10' cy='10' r='8' fill='none' stroke={`color-mix(in oklab, ${c.text} 15%, transparent)`} strokeWidth='3.5' />
                <circle cx='10' cy='10' r='8' fill='none' stroke={c.primary} strokeWidth='3.5' strokeDasharray={`${part / 2} 60`} transform='rotate(-90 10 10)' />
            </svg>
        ) : look.meters === 'line' ? (
            <svg viewBox='0 0 100 24' preserveAspectRatio='none' className='block w-full' style={{ height: u(1.5) }}>
                <path d={`M0 ${20 - part / 8}L18 ${24 - part / 5}L36 15L52 ${part / 5}L70 14L84 ${part / 8}L100 11`} fill='none' stroke={c.primary} strokeWidth={5} />
            </svg>
        ) : (
            <span className='block overflow-hidden' style={{ height: u(high), background: `color-mix(in oklab, ${c.text} 15%, transparent)`, borderRadius: u(0.2) }}>
                <span className='block h-full' style={{ width: `${part}%`, background: c.primary }} />
            </span>
        );
    const meters = (gap = 0.75) => (
        <span className='grid items-center' style={{ gap: u(gap), gridTemplateColumns: `repeat(${Math.max(parts.length, 1)}, minmax(0, 1fr))` }}>
            {parts.map((part, index) => (
                <span key={index}>{meter(part)}</span>
            ))}
        </span>
    );
    const world = (one: Sample, width: number) => <World scene={one.scene} seed={one.name} width={width} className='absolute inset-0' />;

    if (view === 'signin') {
        const side = look.signin === 'side';
        const form = String(look.signinForm);
        const words = String(look.signinWords);
        const place = (spot: string): CSSProperties => ({ justifyContent: { t: 'flex-start', m: 'center', b: 'flex-end' }[spot[0]], alignItems: { l: 'flex-start', c: 'center', r: 'flex-end' }[spot[1]], textAlign: ({ l: 'left', c: 'center', r: 'right' } as const)[spot[1] as 'l'] });
        const above = words === 'form' || (!side && words === form);
        const said = title(brand, at('signinSize'), look.signinPlate && !above ? { background: c.surface, padding: `${u(1.25)} ${u(1.5)}`, borderRadius: u(radius * 1.2) } : side && above ? {} : { color: '#fff' });
        const sheet = (
            <span className='block shrink-0' style={{ width: u(at('signinWidth')), ...(side && look.signinFace === 'bare' ? {} : face()), padding: side && look.signinFace === 'bare' ? 0 : u(1.75) }}>
                {title(t('Sign in'), 1.25)}
                {[0, 1].map((row) => (
                    <span key={row} className='block' style={{ height: u(2.8), marginTop: u(1.2), background: c.background, outline: `${u(0.12)} solid ${c.line}`, borderRadius: u(radius) }} />
                ))}
                <span className='block' style={{ height: u(2.9), marginTop: u(1.4), ...face(1, c.primary) }} />
            </span>
        );
        const picture = <World scene={look.signinWorld as Scene} seed={brand} mood={look.signinMood as 'day'} width={side ? 640 : 880} className='absolute inset-0' />;
        return side ? (
            <span className={cn('flex size-full', form[1] === 'l' && 'flex-row-reverse')} style={{ background: c.background }}>
                <span className='relative flex flex-col overflow-hidden' style={{ width: `${at('signinSplit')}%`, padding: u(2.5), ...(words !== 'none' && !above ? place(words) : {}) }}>
                    {picture}
                    {words !== 'none' && !above && <span className='relative max-w-full'>{said}</span>}
                </span>
                <span className='flex min-w-0 flex-1 flex-col' style={{ padding: u(3), ...place(`${form[0]}c`), textAlign: 'start' }}>
                    {above && said}
                    {sheet}
                </span>
            </span>
        ) : (
            <span className='relative block size-full overflow-hidden'>
                {picture}
                {words !== 'none' && !above && (
                    <span className='absolute inset-0 flex flex-col' style={{ padding: u(3), ...place(words) }}>
                        <span className='max-w-2/3'>{said}</span>
                    </span>
                )}
                <span className='absolute inset-0 flex flex-col' style={{ padding: u(3), ...place(form), textAlign: 'start' }}>
                    {above && <span style={{ alignSelf: 'center', paddingBottom: u(0.75) }}>{said}</span>}
                    {sheet}
                </span>
            </span>
        );
    }

    const menu = String(look.menu);
    const top = menu === 'top';
    const size = at('menuKey');
    const wide = menu === 'rail' ? size + 1.25 : menu === 'stack' ? 7.5 : 15;
    const open = view === 'home' ? 0 : 1;
    const icon = (on: boolean) => {
        const full = on && look.mark === 'fill';
        return { background: full ? 'currentColor' : on ? c.mark : c.quiet, color: 'inherit' };
    };
    const entry = (index: number) => {
        const on = index === open;
        const keys = menu !== 'wide' && !top && look.menuFace === 'keys';
        const back = on && look.mark === 'fill' ? c.primary : keys ? c.surface : 'transparent';
        const high = menu === 'rail' ? size : menu === 'wide' || top ? 2.375 * compact : size + 0.75;
        return (
            <span
                key={index}
                className={cn('flex items-center', menu === 'wide' || top ? '' : 'flex-col justify-center')}
                style={{ height: u(high), width: menu === 'rail' ? u(size) : undefined, gap: u(menu === 'wide' || top ? 0.7 : 0.35), padding: menu === 'rail' ? 0 : `0 ${u(0.75)}`, background: back, borderRadius: u(radius), color: c.background, boxShadow: keys && edge && !on ? `0 ${u(edge)} 0 ${c.line}` : undefined, outline: on && look.mark === 'frame' ? `${u(at('frame') / 16)} solid ${c.frame}` : undefined }}
            >
                <span style={{ width: u(at('menuIcon')), height: u(at('menuIcon')), borderRadius: u(at('menuIcon') * 0.3), ...icon(on) }} />
                {menu !== 'rail' && <span style={{ width: u(menu === 'wide' || top ? 4 + (index % 3) : 3), height: u(0.45), borderRadius: u(0.2), ...icon(on) }} />}
            </span>
        );
    };
    const float = look.menuFloat === true && !top;
    const aside = (
        <span
            className={cn('flex shrink-0', !top && 'flex-col')}
            style={{ width: top ? undefined : u(wide), margin: float ? u(0.875) : 0, gap: u(at('menuGap') + (top || menu === 'wide' ? 0 : edge)), padding: top ? `${u(0.6)} ${u(2)}` : `${u(0.9)} ${u(0.625)}`, background: c.menu, outline: `${u(0.09)} solid ${c.line}`, borderRadius: float ? u(radius * 2) : 0, ...(menu === 'tiles' ? { display: 'grid', gridTemplateColumns: '1fr 1fr', alignContent: 'start' } : {}) }}
        >
            <span className='truncate font-bold' style={{ gridColumn: '1 / -1', fontSize: u(1.2), height: u(top ? 2.4 : 2.6), lineHeight: u(2.4), color: c.text, textAlign: menu === 'rail' ? 'center' : 'start', paddingInline: menu === 'rail' ? 0 : u(0.75), ...head }}>
                {menu === 'rail' ? brand[0] : menu === 'stack' ? brand.slice(0, 6) : brand}
            </span>
            {[0, 1, 2, 3, 4, 5].map(entry)}
        </span>
    );

    const space = 90 - (top ? 0 : wide + (float ? 1.75 : 0));
    const page = Math.min(space - 4, { narrow: 68, full: 160 }[String(look.width)] ?? 88);
    const blocks = (boards[view].length ? boards[view] : start[view]).filter((block) => block.kind !== 'stage' || (look.stage !== false && look.servers !== 'split'));
    const row = (one: Sample, index: number) => (
        <span key={index} className='flex items-center' style={{ height: u(5), padding: u(0.75), gap: u(1.2), ...face(1.6) }}>
            <span className='relative h-full overflow-hidden' style={{ width: u(6), borderRadius: u(0.5) }}>
                {world(one, 560)}
            </span>
            <span className='min-w-0 flex-1'>{title(one.name, 1.125, { fontFamily: undefined, fontWeight: 700, letterSpacing: 0, fontStretch: '100%', fontStyle: 'normal' })}</span>
            {bar(u(4), index % 3 === 2 ? c.quiet : c.running)}
            <span className='w-1/4'>{meters()}</span>
        </span>
    );
    const tile = (one: Sample, index: number) => {
        const poster = look.card === 'poster';
        const text = (
            <span className='block' style={{ padding: `${u(0.875)} ${u(1)}`, ...(poster ? { background: c.surface, borderRadius: u(radius * 1.2) } : {}) }}>
                {title(one.name, 1.125, { fontFamily: undefined, fontWeight: 700, letterSpacing: 0, fontStretch: '100%', fontStyle: 'normal', marginBottom: u(1.4) })}
                {meters()}
            </span>
        );
        return (
            <span key={index} className='relative flex flex-col overflow-hidden' style={{ ...face(1.6), overflow: 'hidden', minHeight: poster ? u(at('tileSize') * 1.3) : undefined, justifyContent: 'flex-end', padding: poster ? u(0.5) : 0 }}>
                {poster ? world(one, 400) : <span className='relative block aspect-[16/10] w-full'>{world(one, 560)}</span>}
                <span className='relative block'>{text}</span>
            </span>
        );
    };
    const inside = (block: Block): ReactNode => {
        switch (block.kind) {
            case 'stage':
                return (
                    <span className='flex flex-col overflow-hidden' style={{ height: u(block.h ? block.h - 1 : at('stageHeight')), borderRadius: u(radius * 2) }}>
                        <span className='relative min-h-0 flex-1'>{world(servers[0], 1100)}</span>
                        <span className='flex items-center' style={{ background: c.surface, padding: `${u(1.1)} ${u(1.5)}`, gap: u(0.6) }}>
                            <span className='min-w-0 flex-1'>{title(servers[0].name, 1.875)}</span>
                            {block.w > 6 && key(c.surface)}
                            {key(c.primary)}
                        </span>
                    </span>
                );
            case 'servers': {
                const room = (page * block.w) / 12 - 1;
                const small = (one: Sample) => title(one.name, 1, { fontFamily: undefined, fontWeight: 700, letterSpacing: 0, fontStretch: '100%', fontStyle: 'normal' });
                if (look.servers === 'table')
                    return (
                        <span className='block overflow-hidden' style={face()}>
                            {servers.map((one, index) => (
                                <span key={index} className='flex items-center' style={{ height: u(3.4), padding: `0 ${u(0.9)}`, gap: u(1), borderTop: index ? `${u(0.09)} solid ${c.line}` : undefined }}>
                                    {look.rowPicture && (
                                        <span className='relative overflow-hidden' style={{ width: u(3.5), height: u(2.25), borderRadius: u(0.35) }}>
                                            {world(one, 560)}
                                        </span>
                                    )}
                                    <span className='min-w-0 flex-1'>{small(one)}</span>
                                    {bar(u(3), index % 3 === 2 ? c.quiet : c.running, 0.4)}
                                    <span className='w-2/5'>{meters(1.2)}</span>
                                </span>
                            ))}
                        </span>
                    );
                if (look.servers === 'list')
                    return (
                        <span className='grid' style={{ gap: `${u(0.6)} ${u(at('tileGap'))}`, gridTemplateColumns: `repeat(${look.listColumns}, minmax(0, 1fr))` }}>
                            {[...servers, ...servers].map((one, index) => (
                                <span key={index} className='flex items-center' style={{ minHeight: u(3.6), padding: `0 ${u(0.9)}`, gap: u(0.9), ...face() }}>
                                    <span className='shrink-0' style={{ width: u(0.7), height: u(0.7), borderRadius: u(0.2), background: index % 3 === 2 ? c.quiet : c.running }} />
                                    <span className='min-w-0 flex-1'>{small(one)}</span>
                                    <span className='w-2/5'>{meters()}</span>
                                </span>
                            ))}
                        </span>
                    );
                if (look.servers === 'split')
                    return (
                        <span className='flex flex-row-reverse items-start' style={{ gap: u(1) }}>
                            <span className='block shrink-0' style={{ width: '30%' }}>
                                {servers.slice(0, 11).map((one, index) => (
                                    <span key={index} className='flex items-center' style={{ height: u(3.6), marginBottom: u(0.4), padding: `0 ${u(0.8)}`, gap: u(0.8), ...face(), outline: index ? undefined : `${u(at('frame') / 16)} solid ${c.frame}` }}>
                                        <span className='shrink-0' style={{ width: u(0.7), height: u(0.7), borderRadius: u(0.2), background: index % 3 === 2 ? c.quiet : c.running }} />
                                        <span className='min-w-0 flex-1'>{small(one)}</span>
                                    </span>
                                ))}
                            </span>
                            <span className='block min-w-0 flex-1 overflow-hidden' style={{ ...face(2), height: u(34) }}>
                                <span className='relative block' style={{ height: '72%' }}>
                                    {world(servers[0], 1100)}
                                </span>
                                <span className='flex items-center' style={{ padding: u(1.2), gap: u(0.6) }}>
                                    <span className='min-w-0 flex-1'>{title(servers[0].name, 1.875)}</span>
                                    {key(c.primary)}
                                </span>
                            </span>
                        </span>
                    );
                const rows = look.servers === 'rows';
                return (
                    <span className={rows ? 'flex flex-col' : 'grid'} style={{ gap: u(rows ? 1 : at('tileGap')), gridTemplateColumns: `repeat(${Math.max(1, Math.floor((room + at('tileGap')) / (at('tileSize') + at('tileGap'))))}, minmax(0, 1fr))` }}>
                        {servers.slice(0, rows ? 10 : 14).map(rows ? row : tile)}
                    </span>
                );
            }
            case 'clock':
                return (
                    <span className='flex h-full flex-col justify-center' style={{ ...face(), padding: `0 ${u(1)}` }}>
                        {title('20:45', 2.6, { fontFamily: undefined, fontStyle: 'normal' })}
                    </span>
                );
            case 'console':
                return (
                    <span className='flex h-full flex-col' style={{ ...face(1.3, c.console), padding: u(1.1), gap: u(0.75) }}>
                        {[38, 52, 30, 61, 44, 25].map((part) => (
                            <span key={part}>{bar(`${part}%`, `color-mix(in oklab, ${c.consoleText} 62%, ${c.console})`, 0.4)}</span>
                        ))}
                    </span>
                );
            case 'graphs':
                return (
                    <span className='grid' style={{ gap: u(1), gridTemplateColumns: `repeat(${block.w > 8 ? 3 : 1}, minmax(0, 1fr))` }}>
                        {[c.chart1, c.chart1, c.chart2].map((ink, index) => (
                            <span key={index} className='block' style={{ height: u(11), padding: u(1), ...face() }}>
                                <svg viewBox='0 0 100 40' preserveAspectRatio='none' className='size-full'>
                                    <path d={['M0 30L14 22L28 26L42 12L56 20L70 9L84 16L100 11V40H0z', 'M0 20L20 19L40 17L60 18L80 14L100 15V40H0z', 'M0 34L16 30L30 33L44 18L58 29L72 26L86 31L100 24V40H0z'][index]} fill={`color-mix(in oklab, ${ink} 38%, ${c.surface})`} />
                                </svg>
                            </span>
                        ))}
                    </span>
                );
            default:
                return (
                    <span className='flex h-full flex-col justify-center' style={{ ...face(), padding: `0 ${u(1)}`, gap: u(0.7) }}>
                        {bar('30%', c.quiet, 0.4)}
                        {bar('55%', c.text, 0.75)}
                    </span>
                );
        }
    };
    const plate = look.head === 'plate';
    const keys = (
        <span className='flex' style={{ gap: u(0.6) }}>
            {[c.surface, c.surface, c.running].map((color, index) => (
                <span key={index}>{key(color)}</span>
            ))}
        </span>
    );

    return (
        <span className={cn('flex size-full overflow-hidden', top ? 'flex-col' : look.side === 'right' && 'flex-row-reverse')} style={{ background: c.background }}>
            {aside}
            <span className='min-w-0 flex-1'>
                <span className='mx-auto block' style={{ width: u(page), paddingTop: u(1.5) }}>
                    {view === 'home' ? (
                        <span className='block' style={{ paddingBottom: u(1.25) }}>
                            {title(t('Your servers'), 1.625)}
                        </span>
                    ) : (
                        <span className='relative flex flex-col justify-end overflow-hidden' style={{ minHeight: look.head === 'slim' ? 0 : u(at('headHeight')), borderRadius: u(radius * 2), marginBottom: u(1.5) }}>
                            {look.head !== 'slim' && <span className='absolute inset-0'>{world(servers[0], 1100)}</span>}
                            <span className='relative flex items-end justify-between' style={{ padding: u(1), background: plate ? undefined : c.surface }}>
                                <span className='min-w-0'>{title(servers[0].name, plate ? 1.875 : 1.5, plate ? { background: c.surface, padding: `${u(0.75)} ${u(1.25)}`, borderRadius: u(radius) } : {})}</span>
                                {keys}
                            </span>
                        </span>
                    )}
                    <span className='grid' style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gridAutoRows: u(1), gridAutoFlow: 'row dense', marginInline: u(-0.5) }}>
                        {blocks.map((block) => (
                            <span key={block.id} className='block min-w-0' style={{ gridColumn: `span ${block.w}`, gridRow: `span ${block.h || (block.kind === 'stage' ? at('stageHeight') + 1 : block.kind === 'graphs' ? (block.w > 8 ? 12 : 36) : 60)}`, padding: `0 ${u(0.5)} ${u(1)}` }}>
                                {inside(block)}
                            </span>
                        ))}
                    </span>
                </span>
            </span>
        </span>
    );
}
