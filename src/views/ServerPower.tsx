import { Bomb, Play, RotateCw, Square } from 'lucide-react';
import { Dialog, cn } from '@pterodactyl/sdk';
import { Slot, type ViewProps } from '@pterodactyl/sdk/theme';
import { t } from '../lang';

/** Three keys, the same place on every page of a server. */
export default function ServerPower({ model, className }: ViewProps<'server.power'>) {
    const { permissions, enabled, actions } = model;
    const key = (word: string, Icon: typeof Play, on: boolean, act: () => void, tone?: string) => (
        <button type='button' className='roost-key' data-shape='square' data-tone={tone} disabled={!on} onClick={act}>
            <Icon className='size-5' aria-hidden /> {word}
        </button>
    );

    return (
        <div className={cn('flex flex-wrap items-center gap-2.5', className)}>
            <Slot name='server.console.power.before' data={model.server} />
            {permissions.start && key(t('Start'), Play, enabled.start, actions.start, 'go')}
            {permissions.restart && key(t('Restart'), RotateCw, enabled.restart, actions.restart)}
            {permissions.stop && !model.killable && key(t('Stop'), Square, enabled.stop, actions.stop, 'stop')}
            {permissions.stop && model.killable && (
                <Dialog.ConfirmTrigger
                    hideCloseIcon
                    title={t('Force it to stop?')}
                    confirm={t('Force stop')}
                    trigger={({ onClick }) => key(t('Force'), Bomb, enabled.kill, onClick, 'stop')}
                    onConfirmed={(_event, close) => {
                        close();
                        actions.kill();
                    }}
                >
                    {t('The server is still saving. Whatever it has not saved yet is lost, and files can break.')}
                </Dialog.ConfirmTrigger>
            )}
            <Slot name='server.console.power.after' data={model.server} />
        </div>
    );
}
