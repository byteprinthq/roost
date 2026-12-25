import { defineThemeConfig } from '@pterodactyl/sdk/vite';
import { words } from './scripts/lang.mjs';

const config = defineThemeConfig({ entry: 'src/theme.tsx', stylesheet: 'src/theme.css', plugins: [words()] });

// What every page of a server needs comes in one file, not in thirty small ones that ask for each other. The studio, the search and the
// large views stay apart and come when somebody opens them.
const always = /\/src\/(?:views\/(?:Frame|ServerFrame|AreaFrame|ServerPower|SearchBox)\.tsx|(?:shell|menu)\/|ahead\.ts|world\/)/;
config.build.rollupOptions.output.codeSplitting = { groups: [{ name: 'frame', test: (id) => always.test(id.replaceAll('\\', '/')) }] };

export default config;
