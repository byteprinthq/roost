import { Alert, Button, ServerContentBlock } from '@pterodactyl/sdk';
import { Slot, View, type ServerConsoleModel, type ViewProps } from '@pterodactyl/sdk/theme';
import Board from '../board/Board';
import type { Block } from '../board/blocks';
import { useLook } from '../look';
import { closeWindow, windows } from '../shell/state';
import { useWide } from '../shell/useMedia';
import { t } from '../lang';

const notices: Record<NonNullable<ServerConsoleModel['notice']>, string> = {
    maintenance: t('The machine of this server is under maintenance. It cannot be controlled right now.'),
    installing: t('This server is being installed. Most things wait until that is done.'),
    transferring: t('This server is moving to another machine.'),
};

/** Where a server lands: blocks the owner can arrange. ServerFrame shows the power buttons. */
export default function ConsolePage({ model, active, className }: ViewProps<'page.server.console'>) {
    const open = windows.use();
    const away = [useWide(), useLook().windows, open.includes('console')].every(Boolean);

    const page = ({ kind }: Block) => {
        if (kind === 'graphs') return <View name='server.graphs' />;
        if (kind !== 'console') return <View name='server.stats' className={`only-${kind}`} />;
        // One console at a time: a second one would make the machine send every line twice.
        if (!away) return <View name='server.terminal' className='h-full max-h-none' />;
        return (
            <div className='roost-box flex h-full flex-wrap items-center justify-center gap-4 p-4 text-sm'>
                {t('The console is in its own window.')}
                <Button size='small' color='grey' onClick={() => closeWindow('console')}>
                    {t('Bring it back')}
                </Button>
            </div>
        );
    };

    return (
        <ServerContentBlock title={active ? t('Console') : undefined} className={className}>
            {model.notice && (
                <Alert type='warning' className='mb-4'>
                    {notices[model.notice]}
                </Alert>
            )}
            <Slot name='server.console.before' data={model.server} />
            <Board name='server' page={page} />
            <Slot name='server.console.after' data={model.server} />
            {model.features.map((name) => (
                <View key={name} name={name} />
            ))}
        </ServerContentBlock>
    );
}
