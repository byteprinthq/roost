import { httpErrorToHuman } from '@pterodactyl/sdk';
import { t } from '../lang';

/** What went wrong, in the language of the page. The panel answers in English; a number in it is a value. */
export function why(cause: unknown): string {
    const said = httpErrorToHuman(cause);
    const number = /\b\d+\b/.exec(said)?.[0];
    return number ? t(said.replace(number, '{{number}}'), { number }) : t(said);
}
