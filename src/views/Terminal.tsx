import { useEffect, useState, type KeyboardEvent } from 'react';
import { ArrowDown } from 'lucide-react';
import { Button, Spinner, cn } from '@pterodactyl/sdk';
import type { ServerConsoleCommand, ViewProps } from '@pterodactyl/sdk/theme';
import { useLook } from '../look';
import { t } from '../lang';

function press(command: ServerConsoleCommand, event: KeyboardEvent) {
    const act = { ArrowUp: command.previous, ArrowDown: command.next, Enter: command.submit }[event.key];
    if (!act || event.nativeEvent.isComposing) return;
    event.preventDefault();
    act();
}

/** The console. Its box decides how big it is: a page, or a floating window. */
export default function Terminal({ model, className }: ViewProps<'server.terminal'>) {
    const { command } = model;
    const { consoleFont } = useLook();
    // The console measures its letters once, so it waits a moment for a font that is on its way, and starts again with another one.
    const [font, setFont] = useState(consoleFont === 'usual' ? consoleFont : null);
    useEffect(() => {
        let here = true;
        const family = getComputedStyle(document.documentElement).getPropertyValue('--font-mono') || 'monospace';
        const late = new Promise((done) => setTimeout(done, 1500));
        void Promise.race([document.fonts?.load(`12px ${family}`).catch(() => undefined), late]).then(() => here && setFont(consoleFont));
        return () => {
            here = false;
        };
    }, [consoleFont]);

    return (
        <section
            aria-label={t('Console')}
            // The console would keep the Tab key to itself, and nobody could leave it with the keyboard.
            onKeyDownCapture={(event) => event.key === 'Tab' && event.stopPropagation()}
            onKeyUp={(event) => event.key === 'Tab' && (event.currentTarget.dataset.keys = '')}
            onBlur={(event) => delete event.currentTarget.dataset.keys}
            className={cn('roost-console roost-box flex h-[32rem] max-h-[75dvh] min-w-0 flex-col overflow-hidden', className)}
        >
            <div className='relative min-h-0 flex-1 bg-terminal p-3 font-mono text-sm'>
                {font && <model.Terminal key={font} />}
                {model.loading && (
                    <div className='absolute inset-0 grid place-items-center'>
                        <Spinner size='large' />
                    </div>
                )}
                {model.failed && (
                    <div role='alert' dir='auto' className='absolute inset-0 flex flex-col items-center justify-center gap-3 text-terminal-foreground'>
                        {t('The console could not be loaded.')}
                        <Button size='xsmall' color='grey' onClick={model.retry}>
                            {t('Try again')}
                        </Button>
                    </div>
                )}
                {model.scrolledUp && (
                    <Button size='xsmall' color='grey' className='absolute end-5 bottom-3' onClick={model.scrollToBottom}>
                        <ArrowDown className='size-3.5' aria-hidden />{' '}{t('Newest')}
                    </Button>
                )}
            </div>
            {command.allowed && (
                <label className='flex items-center gap-2 border-t border-border bg-terminal ps-4 font-mono text-sm text-terminal-foreground'>
                    <span aria-hidden>$</span>
                    <input
                        aria-label={t('Command')}
                        placeholder={command.disabled ? t('Not connected') : t('Type a command')}
                        autoCapitalize='none'
                        autoCorrect='off'
                        autoComplete='off'
                        spellCheck={false}
                        disabled={command.disabled}
                        value={command.value}
                        onChange={(event) => command.setValue(event.currentTarget.value)}
                        onKeyDown={(event) => press(command, event)}
                        className='min-w-0 flex-1 border-0 bg-transparent py-3 ps-0 font-mono text-sm text-terminal-foreground placeholder:text-terminal-foreground/60 focus:ring-0'
                    />
                </label>
            )}
        </section>
    );
}
