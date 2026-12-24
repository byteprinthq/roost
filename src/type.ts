/**
 * The fonts Roost brings, each under the SIL Open Font License, see src/fonts. The files are in src/.fonts, which the packer leaves out: what is needed is in dist. The browser loads a file only when
 * something on the page is written with it. `files` is the start of the name of a file, then its weights.
 */
interface Font {
    readonly label: string;
    readonly family: string;
    /** What it is good for: text, headlines, the console. Numbers can have any of them. */
    readonly good: string;
    readonly weights?: string;
    readonly files?: string;
    readonly cyrillic?: boolean;
    readonly slanted?: boolean;
    readonly wide?: boolean;
}
export const fonts: Readonly<Record<string, Font>> = {
    rubik: { label: 'Rubik', family: 'Rubik', good: 'text head' },
    inter: { label: 'Inter', family: 'Inter', good: 'text head', weights: '100 900', files: 'inter-*-wght', cyrillic: true },
    manrope: { label: 'Manrope', family: 'Manrope', good: 'text head', weights: '200 800', files: 'manrope-*-wght', cyrillic: true },
    nunito: { label: 'Nunito', family: 'Nunito', good: 'text head', weights: '200 1000', files: 'nunito-*-wght', cyrillic: true },
    exo: { label: 'Exo 2', family: 'Exo 2', good: 'text head', weights: '100 900', files: 'exo-2-*-wght', cyrillic: true },
    space: { label: 'Space Grotesk', family: 'Space Grotesk', good: 'text head', weights: '300 700', files: 'space-grotesk-*-wght' },
    archivo: { label: 'Archivo', family: 'Archivo', good: 'text head', weights: '100 900', files: 'archivo-*-wdth', wide: true },
    outfit: { label: 'Outfit', family: 'Outfit', good: 'head' },
    montserrat: { label: 'Montserrat, slanted', family: 'Montserrat', good: 'head', slanted: true },
    oxanium: { label: 'Oxanium', family: 'Oxanium', good: 'head', weights: '200 800', files: 'oxanium-*-wght' },
    chakra: { label: 'Chakra Petch', family: 'Chakra Petch', good: 'head', weights: '500,700', files: 'chakra-petch-*-%' },
    fredoka: { label: 'Fredoka', family: 'Fredoka', good: 'head', weights: '300 700', files: 'fredoka-*-wght' },
    teko: { label: 'Teko', family: 'Teko', good: 'head', weights: '300 700', files: 'teko-*-wght' },
    russo: { label: 'Russo One', family: 'Russo One', good: 'head', weights: '400', files: 'russo-one-*-%', cyrillic: true },
    bungee: { label: 'Bungee', family: 'Bungee', good: 'head', weights: '400', files: 'bungee-*-%' },
    cinzel: { label: 'Cinzel', family: 'Cinzel', good: 'head', weights: '400 900', files: 'cinzel-*-wght' },
    pixelify: { label: 'Pixelify Sans', family: 'Pixelify Sans', good: 'head', weights: '400 700', files: 'pixelify-sans-*-wght', cyrillic: true },
    press: { label: 'Press Start 2P', family: 'Press Start 2P', good: 'head', weights: '400', files: 'press-start-2p-*-%', cyrillic: true },
    jetbrains: { label: 'JetBrains Mono', family: 'JetBrains Mono', good: 'head mono', weights: '100 800', files: 'jetbrains-mono-*-wght', cyrillic: true },
    spacemono: { label: 'Space Mono', family: 'Space Mono', good: 'head mono' },
    own1: { label: 'Your font 1', family: 'Roost own 01', good: 'text head mono' },
    own2: { label: 'Your font 2', family: 'Roost own 02', good: 'text head mono' },
    own3: { label: 'Your font 3', family: 'Roost own 03', good: 'text head mono' },
    own4: { label: 'Your font 4', family: 'Roost own 04', good: 'text head mono' },
};

/** Letters a font does not have, such as Arabic ones, come from Rubik, then from the device. */
export const stack = (id: string): string => (fonts[id].good.endsWith('mono') && !id.startsWith('own') ? `'${fonts[id].family}', ui-monospace, Menlo, Consolas, monospace` : `'${fonts[id].family}', 'Rubik', system-ui, sans-serif`);

/** The number of an uploaded font for its place in the lists: "own2" is "02". */
export const slotOf = (id: string): string | null => (/^own\d$/.test(id) ? `0${id.slice(3)}` : null);
