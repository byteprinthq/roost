import { shared } from './shell/shared';

/** An icon or a font the owner brought. The panel checked it and gave it an address. */
export interface OwnFile {
    readonly url: string;
    readonly name: string;
    /** An icon in the colour of the words beside it, instead of its own colours. */
    readonly paint?: boolean;
    /** A font that holds every weight in one file. */
    readonly flexible?: boolean;
}
export interface OwnFiles {
    readonly icon: Readonly<Record<string, OwnFile>>;
    readonly font: Readonly<Record<string, OwnFile>>;
}

/** Icons are named like the panel names them, "own:03" is the owner's third, "none" is no icon. */
export const iconName = (value: unknown): value is string => typeof value === 'string' && /^(?:own:\d\d|[a-z][a-z0-9-]{0,63})$/.test(value);

export const files = shared<OwnFiles>({ icon: {}, font: {} });

/** Files as the panel sends them. PHP writes an empty list for "none". */
export function readFiles(value: unknown): void {
    const { icon, font } = (value ?? {}) as Record<string, unknown>;
    const good = (list: unknown) =>
        Object.fromEntries(
            Object.entries(list && !Array.isArray(list) ? (list as Record<string, OwnFile>) : {}).filter(([number, one]) => /^\d\d$/.test(number) && /^\/extension-files\/roost\/[a-f0-9]{40}\.\w{3,5}$/.test(String(one?.url)))
        );
    files.set({ icon: good(icon), font: good(font) });
}

let faces: FontFace[] = [];
/** Own fonts by their number. The browser fetches one when something is written with it. */
function showFonts(): void {
    faces.forEach((face) => document.fonts?.delete(face));
    faces = Object.entries(files.get().font).map(([number, { url, flexible }]) => new FontFace(`Roost own ${number}`, `url(${JSON.stringify(url)})`, { display: 'swap', ...(flexible ? { weight: '100 900', stretch: '50% 200%' } : {}) }));
    faces.forEach((face) => document.fonts?.add(face));
}
files.watch(showFonts);

/** Lines of icons that stand in for others, by name. Drawn.tsx reads them from the panel's set. */
export const lines = shared<Readonly<Record<string, string>>>({});

/** An icon as CSS, for a drawing that is already on the page and belongs to somebody else. */
export function drawing(name: string, line: unknown): string[] {
    if (name.startsWith('own:')) {
        const own = files.get().icon[name.slice(4)];
        return own ? css(`url(${JSON.stringify(own.url)})`, own.paint !== false) : [];
    }
    const found = lines.get()[name];
    if (!found) return [];
    const width = Number(line) || Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--roost-stroke')) || 2;
    return css(`url("data:image/svg+xml,${encodeURIComponent(found.replace(/ stroke-width="[^"]*"/, ` stroke-width="${width}"`)).replaceAll("'", '%27').replaceAll('(', '%28').replaceAll(')', '%29')}")`, true);
}
const css = (url: string, paint: boolean) =>
    paint ? ['background-color:currentColor', `mask:${url} center/contain no-repeat`] : [`background:${url} center/contain no-repeat`];
