import type { ServerCardModel, ServerCardState } from '@pterodactyl/sdk/theme';
import { shared } from './state';

/** One word for everything that can be up with a server in a list. */
export const stateOf = (state: ServerCardState): string => (state.kind === 'ready' ? state.power : state.kind === 'unavailable' ? state.reason : 'checking');

interface Ask {
    readonly was: string;
    readonly word: string;
}
/** The panel looks at a list again every 30 seconds. Until then a server shows what somebody just asked of it. */
const asks = shared<Readonly<Record<string, Ask>>>({});
export function ask({ uuid, state }: ServerCardModel, word: 'starting' | 'stopping'): void {
    const one = { was: stateOf(state), word };
    asks.set({ ...asks.get(), [uuid]: one });
    setTimeout(() => {
        const { [uuid]: last, ...rest } = asks.get();
        if (last === one) asks.set(rest);
    }, 35_000);
}

/** Tells the word for a server: what was asked of it, until the panel reports something new. */
export function useStates(): (model: ServerCardModel) => string {
    const open = asks.use();
    return ({ uuid, state }) => {
        const now = stateOf(state);
        return open[uuid]?.was === now ? open[uuid].word : now;
    };
}
