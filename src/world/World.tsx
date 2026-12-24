import { memo, useCallback, useState, type CSSProperties } from 'react';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { useContent } from '../content';
import { pictureOf, useLook } from '../look';
import { H, world, type Ink, type Scene, type Shape } from './draw';
import { anyOf, guess } from './pick';

type Server = ViewProps<'layout.server'>['model']['server'];
/** Night: off. Dawn: starting. Dusk: stopping, or not known yet. */
export type Mood = 'day' | 'dawn' | 'dusk' | 'night';
export const moodOf = (state: string | null | undefined): Mood => (state === 'running' ? 'day' : state === 'starting' ? 'dawn' : state === 'stopping' || state === 'checking' || !state ? 'dusk' : 'night');

const drawn = new Map<string, Shape[]>();
function shapes(scene: Scene, seed: string, width: number): Shape[] {
    const key = `${scene}:${seed}:${width}`;
    let found = drawn.get(key);
    if (!found) drawn.set(key, (found = world(scene, seed, width)));
    return found;
}
/**
 * The slow life of the worlds. The browser would paint a large landscape sixty times a second for a cloud that needs a
 * minute to cross it. So the movements stand still, and this turns them on a little at a time, a dozen times a second:
 * only for large pictures and the tile somebody is on, only while they can be seen, never at night.
 */
const inView = new Set<SVGSVGElement>();
let timer = 0;
let turns = 0;
let moving: Animation[] = [];
const STEP = 80;
function turn() {
    if (turns++ % 6 === 0)
        moving = [...inView].flatMap((svg) =>
            svg.dataset.mood !== 'night' && ('live' in svg.dataset || svg.closest(".roost-tile:is(:hover, [data-on='true'])")) ? svg.getAnimations({ subtree: true }) : []
        );
    // One the page took away, for example because somebody wants less movement, would come back if it were touched.
    for (const one of moving) if (one.playState !== 'idle') one.currentTime = Number(one.currentTime ?? 0) + STEP;
}
function run() {
    const wanted = inView.size > 0 && !document.hidden;
    if (wanted && !timer) timer = window.setInterval(turn, STEP);
    if (!wanted && timer) {
        clearInterval(timer);
        timer = 0;
    }
}
const seen =
    typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
              for (const { target, isIntersecting } of entries) {
                  if (isIntersecting) inView.add(target as SVGSVGElement);
                  else inView.delete(target as SVGSVGElement);
              }
              run();
          });
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', run);

/**
 * Small worlds are drawn when somebody comes near them, so a page with hundreds of servers opens as fast as one with ten.
 * A few in each picture of the screen: a row of new ones never holds up the scrolling, and what flew past is not drawn at all.
 */
const coming = new Map<Element, () => void>();
const waiting = new Set<Element>();
const AT_ONCE = 2;
function drawSome() {
    for (const element of [...waiting].slice(0, AT_ONCE)) {
        waiting.delete(element);
        coming.get(element)?.();
    }
    if (waiting.size) requestAnimationFrame(drawSome);
}
const near =
    typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
              (entries) => {
                  const idle = !waiting.size;
                  for (const { target, isIntersecting } of entries) {
                      if (isIntersecting) waiting.add(target);
                      else waiting.delete(target);
                  }
                  if (idle && waiting.size) requestAnimationFrame(drawSome);
              },
              { rootMargin: '500px' }
          );

const color = (ink: Ink) => (typeof ink === 'number' ? `color-mix(in oklab, var(--near) ${ink}%, var(--sky))` : `var(--${ink})`);

interface Props {
    scene: Scene;
    seed: string;
    mood?: Mood;
    width?: number;
    picture?: string | null;
    className?: string;
}
export const World = memo(function World({ scene, seed, mood = 'day', width = 560, picture, className = '' }: Props) {
    const large = width > 900;
    const [drawing, setDrawing] = useState(large || !near);
    const watch = useCallback((element: SVGSVGElement | null) => {
        if (!element || !near || !seen) return;
        coming.set(element, () => {
            near.unobserve(element);
            setDrawing(true);
        });
        near.observe(element);
        seen.observe(element);
        return () => {
            near.unobserve(element);
            coming.delete(element);
            waiting.delete(element);
            seen.unobserve(element);
            inView.delete(element);
            run();
        };
    }, []);
    if (picture) return <img src={picture} alt='' loading='lazy' referrerPolicy='no-referrer' data-mood={mood} className={`roost-world object-cover ${className}`} />;
    return (
        <svg key={scene} ref={watch} data-scene={scene} data-mood={mood} data-live={large ? '' : undefined} style={{ '--wide': width } as CSSProperties} viewBox={`0 0 ${width} ${H}`} preserveAspectRatio='xMidYMax slice' aria-hidden className={`roost-world ${className}`}>
            {drawing &&
                shapes(scene, seed, width).map(({ d, ink, see, line, move }, index) => (
                    <path key={index} data-move={move} d={d} opacity={see} strokeWidth={line} style={line ? { fill: 'none', stroke: color(ink) } : { fill: color(ink) }} />
                ))}
        </svg>
    );
});

/** The world of a server: what the owner decided, else what its game tells, else the one of the design. */
export function useWorld(server: Server): { scene: Scene; seed: string; picture: string | null } {
    const { worlds } = useContent();
    const { worldElse } = useLook();
    const { name, description, egg_tags: tags, docker_image: image, invocation, uuid } = server.attributes;
    const all = [name, description, tags?.join(' '), image, invocation, uuid, server.attributes.identifier].join(' ').toLowerCase();
    const rule = worlds.find((one) => one.match.trim() && all.includes(one.match.trim().toLowerCase()));
    return { scene: rule?.scene ?? guess([tags?.join(' '), image, name, invocation]) ?? (worldElse && worldElse !== 'own' ? (worldElse as Scene) : anyOf(uuid)), seed: uuid, picture: rule?.picture || null };
}

export function ServerWorld({ server, state, width, className }: { server: Server; state: string | null; width?: number; className?: string }) {
    const look = useLook();
    const world = useWorld(server);
    return <World {...world} picture={pictureOf(look, world.picture)} mood={look.night ? moodOf(state) : 'day'} width={width} className={className} />;
}
