import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AppWindow } from 'lucide-react';
import { DropdownMenu, DropdownMenuItem, usePanelLocation } from '@pterodactyl/sdk';
import { Main, Slot, View, type ViewProps } from '@pterodactyl/sdk/theme';
import { PageBoard } from '../board/Board';
import { useLook } from '../look';
import Tabs from '../menu/Tabs';
import Back from '../shell/Back';
import State from '../shell/StateSign';
import Windows, { kinds, kindsFor } from '../shell/Windows';
import { isPopup, openWindow, serverHere, serverPlaces } from '../shell/state';
import { useWide } from '../shell/useMedia';
import { ServerWorld } from '../world/World';
import { late, t } from '../lang';

/** Above every page of a server: its world, its name and the power keys. Large where you land, low on the other pages. */
export default function ServerFrame({ model, children }: ViewProps<'layout.server'>) {
    late.use();
    const look = useLook();
    const windows = useWide() && look.windows && model.conflict === null && !isPopup();
    const { pathname } = usePanelLocation();
    const home = pathname.replace(/\/+$/, '').endsWith(model.identifier);
    const state = model.conflict ?? model.state;
    const { uuid, limits } = model.server.attributes;
    useEffect(() => {
        serverHere.set({ uuid, cpu: limits.cpu ?? 0, memory: limits.memory ?? 0, disk: limits.disk ?? 0 });
        return () => serverHere.set(null);
    }, [uuid, limits.cpu, limits.memory, limits.disk]);

    const [before, after] = [serverPlaces.before.use(), serverPlaces.after.use()];
    const world = <ServerWorld server={model.server} state={state} width={1900} className='absolute inset-0' />;
    const keys = (
        <div className='flex flex-wrap items-center gap-2.5 pb-[3px]'>
            {windows && (
                <DropdownMenu
                    className='w-52'
                    triggerClassName='roost-key min-w-[4.75rem] px-2.5 h-[4.25rem] flex-col'
                    triggerContent={
                        <>
                            <AppWindow className='size-5' aria-hidden />{' '}{t('Windows')}
                        </>
                    }
                >
                    {kindsFor(model).map((kind) => (
                        <DropdownMenuItem key={kind} onClick={() => openWindow(kind)}>
                            {kinds[kind].title}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenu>
            )}
            {/* No power keys while the server is installed, moved or suspended. */}
            {model.conflict === null && <View name='server.power' />}
        </div>
    );

    return (
        <Main>
            <header className='page-width mt-4 sm:mt-6'>
                {look.head === 'plate' ? (
                    <div className='roost-head flex flex-col justify-end p-3 sm:p-4' data-small={!home}>
                        {world}
                        <State state={state} className='absolute start-4 top-4 sm:start-5 sm:top-5' />
                        <div className='relative mt-14 flex flex-wrap items-end justify-between gap-3 sm:mt-0'>
                            <h1 dir='auto' className={`roost-plate max-w-full min-w-0 truncate px-5 font-bold ${home ? 'py-3 text-2xl sm:text-3xl' : 'mt-10 py-2.5 text-xl'}`}>{model.name}</h1>
                            {keys}
                        </div>
                    </div>
                ) : (
                    <div className='roost-head flex flex-col' data-small={!home} data-slim={look.head === 'slim'}>
                        {look.head === 'bar' && <div className='relative min-h-16 flex-1'>{world}</div>}
                        <div className='relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-card px-4 py-3 sm:px-5'>
                            <div className='flex min-w-0 items-center gap-4'>
                                {look.head === 'slim' && <span className='roost-picture relative size-14 shrink-0 overflow-hidden'>{world}</span>}
                                <div className='min-w-0'>
                                    <h1 dir='auto' className={`truncate leading-tight font-bold ${home ? 'text-2xl' : 'text-xl'}`}>{model.name}</h1>
                                    <State state={state} className='px-0' />
                                </div>
                            </div>
                            {keys}
                        </div>
                    </div>
                )}
            </header>
            {!isPopup() && <Tabs model={model} />}
            {!isPopup() && <Back area={{ ...model, kind: 'server' }} />}
            <PageBoard>{children}</PageBoard>
            {windows && <Windows server={model} />}
            {before && createPortal(<Slot name='server.navigation.before' data={model.server} />, before)}
            {after && createPortal(<Slot name='server.navigation.after' data={model.server} />, after)}
        </Main>
    );
}
