import { useState } from 'react';
import { CircleAlert, Info, PartyPopper, TriangleAlert, X } from 'lucide-react';
import { useContent, type Alert } from '../content';
import Words from '../words';
import { t } from '../lang';

const looks = {
    info: { icon: Info, tone: 'text-accent', edge: 'border-accent/60' },
    success: { icon: PartyPopper, tone: 'text-success', edge: 'border-success/60' },
    warning: { icon: TriangleAlert, tone: 'text-warning', edge: 'border-warning/60' },
    danger: { icon: CircleAlert, tone: 'text-destructive', edge: 'border-destructive/60' },
};
const KEY = 'roost:closed';

/** A closed alert comes back when its words change. */
const mark = ({ id, title, text }: Alert) => `${id}:${title ?? ''}:${text ?? ''}`;

function closedOnes(): string[] {
    try {
        const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
        return Array.isArray(list) ? list.map(String) : [];
    } catch {
        return [];
    }
}

export const isDue = ({ from, until }: Alert, now = Date.now()) => (!from || Date.parse(from) <= now) && (!until || Date.parse(until) > now);

export function AlertBox({ alert, onClose }: { alert: Alert; onClose?: () => void }) {
    const { icon: Icon, tone, edge } = looks[alert.kind] ?? looks.info;

    return (
        <div role={alert.kind === 'danger' ? 'alert' : 'status'} data-id={alert.id} className={`roost-box roost-alert roost-enter flex items-start gap-3 px-4 py-3 text-sm ${edge}`}>
            <Icon className={`mt-0.5 size-4 shrink-0 ${tone}`} aria-hidden />
            <div className='min-w-0 flex-1 wrap-anywhere'>
                {alert.title && <p className='font-bold'>{alert.title}</p>}
                {alert.text && <Words text={alert.text} />}
            </div>
            {onClose && (
                <button type='button' aria-label={t('Close')} onClick={onClose} className='roost-press shrink-0 cursor-pointer text-muted-foreground transition-colors hover:text-foreground'>
                    <X className='size-4' aria-hidden />
                </button>
            )}
        </div>
    );
}

export default function Alerts({ places, className = '' }: { places: readonly Alert['place'][]; className?: string }) {
    const { alerts } = useContent();
    const [closed, setClosed] = useState(closedOnes);
    const shown = alerts.filter((alert) => places.includes(alert.place) && isDue(alert) && !(alert.closable && closed.includes(mark(alert))));
    if (!shown.length) return null;

    const close = (alert: Alert) => {
        // Only what still exists is worth remembering.
        const next = [...closed.filter((entry) => alerts.some((one) => mark(one) === entry)), mark(alert)];
        setClosed(next);
        try {
            localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
            // It comes back with the next page then.
        }
    };

    return (
        <div className={`space-y-2 ${className}`}>
            {shown.map((alert) => (
                <AlertBox key={alert.id} alert={alert} onClose={alert.closable ? () => close(alert) : undefined} />
            ))}
        </div>
    );
}
