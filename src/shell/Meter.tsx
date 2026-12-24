import { ProgressBar } from '@pterodactyl/sdk';
import type { ServerStatMetric } from '@pterodactyl/sdk/theme';
import { useLook } from '../look';
import { useHistory } from './history';

const tones = { warning: 'text-warning', danger: 'text-destructive' };
const toneOf = (metric: ServerStatMetric) => (metric.alarm ? tones[metric.alarm] : 'text-primary');
export const shareOf = ({ value, limit }: ServerStatMetric) => (limit > 0 ? Math.min((value / limit) * 100, 100) : 0);

/** The last minutes as a line. Without a limit the highest value is the top. */
function Line({ name, metric }: { name: string; metric: ServerStatMetric }) {
    const values = useHistory(name, metric.value, metric);
    const list = values.length > 1 ? values : [metric.value, metric.value];
    const top = Math.max(metric.limit > 0 ? Math.min(metric.limit, Math.max(...list) * 2.5 || metric.limit) : 0, ...list, 1e-6);
    const points = list.map((value, at) => `${((at / (list.length - 1)) * 100).toFixed(2)},${(22 - (value / top) * 20).toFixed(2)}`);
    return (
        <svg viewBox='0 0 100 24' preserveAspectRatio='none' className={`roost-line block h-6 w-full ${toneOf(metric)}`} aria-hidden>
            <path d={`M0,24 L${points.join(' L')} L100,24 Z`} fill='currentColor' opacity={0.16} />
            <path d={`M${points.join(' L')}`} fill='none' stroke='currentColor' strokeWidth={1.75} strokeLinejoin='round' vectorEffect='non-scaling-stroke' />
        </svg>
    );
}

/** A ring with the percent in it. Without a limit there is nothing to fill, so it stays away. */
export function Ring({ label, metric, size = 44 }: { label: string; metric: ServerStatMetric; size?: number }) {
    if (metric.limit <= 0) return null;
    const share = shareOf(metric);
    return (
        <svg viewBox='0 0 44 44' width={size} height={size} role='img' aria-label={`${label} ${share.toFixed(0)}%`} className={`roost-ring shrink-0 ${toneOf(metric)}`}>
            <circle cx={22} cy={22} r={18.5} fill='none' stroke='var(--foreground)' strokeOpacity={0.14} strokeWidth={5} />
            <circle cx={22} cy={22} r={18.5} pathLength={100} fill='none' stroke='currentColor' strokeWidth={5} strokeDasharray={`${share} 100`} strokeLinecap={share > 2 ? 'round' : 'butt'} transform='rotate(-90 22 22)' className='roost-ring-fill' />
            <text x={22} y={22} textAnchor='middle' dominantBaseline='central' className='fill-foreground tabular-nums' style={{ fontSize: 12, fontWeight: 600 }}>
                {share.toFixed(0)}
            </text>
        </svg>
    );
}

/** How full something is, as the owner likes to see it. A limit of 0 means no limit, so there is nothing to fill. A ring stands beside the words, see Fact.tsx. */
export default function Meter({ label, metric, name }: { label: string; metric: ServerStatMetric; /** Whose number it is, for the line of the last minutes. */ name: string }) {
    const { meters } = useLook();
    if (meters === 'line') return <Line name={name} metric={metric} />;
    if (metric.limit <= 0 || meters === 'none' || meters === 'ring') return null;
    return <ProgressBar value={shareOf(metric)} label={label} tone={metric.alarm ?? 'accent'} />;
}
