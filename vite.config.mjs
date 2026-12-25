import { defineThemeConfig } from '@pterodactyl/sdk/vite';
import { words } from './scripts/lang.mjs';

/** src/files.ts is empty for whoever reads the code without this build; here the words of all languages take its place. */
const files = { name: 'roost-files', enforce: 'pre', resolveId(id, from) { return id === './files' && from?.replaceAll('\\', '/').endsWith('/src/lang.ts') ? this.resolve('virtual:words', from) : null; } };
const config = defineThemeConfig({ entry: 'src/theme.tsx', stylesheet: 'src/theme.css', plugins: [files, words()] });

// What every page of a server needs comes in one file, not in thirty small ones that ask for each other. The studio, the search and the
// large views stay apart and come when somebody opens them.
const always = /\/src\/(?:views\/(?:Frame|ServerFrame|AreaFrame|ServerPower|SearchBox)\.tsx|(?:shell|menu)\/|ahead\.ts|world\/)/;
config.build.rollupOptions.output.codeSplitting = { groups: [{ name: 'frame', test: (id) => always.test(id.replaceAll('\\', '/')) }] };

export default config;
