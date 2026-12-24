import { useLayoutEffect, useRef, useState } from 'react';
import { NamedIcon, loadIconNames } from '@pterodactyl/sdk';
import { useContent } from '../content';
import { files, lines } from '../drawn';

/** The mark of Byteprint. Its loose piece is pale beside light writing and deep beside dark writing, so it stands out on a pressed entry too. */
function Mark({ size, className }: { size: number; className: string }) {
    return (
        <svg width={size} height={size} viewBox='0 0 65 67' aria-hidden data-icon='byteprint' className={className}>
            <path
                fill='#E0195F'
                d='M5 10h16a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5zM5 39h16a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V44a5 5 0 0 1 5-5zM34 39h16a5 5 0 0 1 5 5v16a5 5 0 0 1-5 5H34a5 5 0 0 1-5-5V44a5 5 0 0 1 5-5z'
            />
            <rect x={37} y={2} width={26} height={26} rx={5} fill='#FFC4DA' style={{ fill: 'oklch(from currentColor clamp(0.38, (l - 0.5) * 99, 0.87) 0.1 0)' }} />
        </svg>
    );
}

/** Any icon the owner can choose: one of the panel, an own one, or none. */
export default function Icon({ name, size = 18, className = 'shrink-0' }: { name: string | null | undefined; size?: number; className?: string }) {
    const own = files.use().icon;
    if (!name || name === 'none') return null;
    if (name === 'byteprint') return <Mark size={size} className={className} />;
    if (!name.startsWith('own:')) return <NamedIcon name={name} size={size} className={className} aria-hidden />;
    const file = own[name.slice(4)];
    if (!file) return null;
    const url = `url(${JSON.stringify(file.url)})`;
    // A drawing, so that everything the owner says about icons counts for it too.
    return (
        <svg
            width={size}
            height={size}
            aria-hidden
            data-icon={name}
            className={className}
            style={file.paint === false ? { background: `${url} center / contain no-repeat` } : { backgroundColor: 'currentColor', mask: `${url} center / contain no-repeat` }}
        />
    );
}

/** Reads the lines of icons that take the place of others on parts of the panel. */
export function Drawn() {
    const { rules } = useContent();
    const box = useRef<HTMLSpanElement>(null);
    const [ready, setReady] = useState(false);
    const names = [...new Set(rules.flatMap(({ set }) => (typeof set.icon === 'string' && !set.icon.startsWith('own:') ? [set.icon] : [])))];
    const key = names.join();
    useLayoutEffect(() => {
        if (!key) return;
        if (!ready) {
            void loadIconNames().then(() => setReady(true));
            return;
        }
        const found = Object.fromEntries(names.map((name, at) => [name, box.current?.children[at]?.outerHTML ?? '']).filter(([, svg]) => svg?.startsWith('<svg')));
        lines.set({ ...lines.get(), ...found });
    }, [key, ready]);

    return (
        <span ref={box} hidden>
            {ready && names.map((name) => <NamedIcon key={name} name={name} />)}
        </span>
    );
}
