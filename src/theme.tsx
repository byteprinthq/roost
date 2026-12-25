import { defineTheme } from '@pterodactyl/sdk/theme';
import { watchLinks } from './ahead';
import { LISTS, getContent, setContent, watchContent } from './content';
import { ready } from './lang';
import { files, lines, readFiles } from './drawn';
import { preview, restoreDraft } from './look';
import { showWords } from './said';
import { parts } from './parts';
import { markPage, showRules } from './rules';
import { designer } from './shell/state';

export default defineTheme({
    views: parts,
    setup({ config, screens }) {
        readFiles(config.files);
        setContent(config.content, config.guest);
        screens.register('designer', () => ready.then(() => import('./designer/Page')));
        markPage(location.pathname);
        watchLinks();
        // The studio itself stays as it is, whatever somebody does to the parts of the panel in it.
        const show = () => {
            const still = designer.get() && !preview;
            showRules(still ? [] : getContent().rules);
            showWords(still ? [] : getContent().words);
        };
        watchContent(show);
        designer.watch(show);
        files.watch(show);
        lines.watch(show);
        show();
        if (!preview) return;
        restoreDraft();
        try {
            const draft = sessionStorage.getItem(LISTS);
            if (draft) setContent(JSON.parse(draft));
        } catch {
            // Without storage the studio sends the draft a moment later.
        }
    },
});
