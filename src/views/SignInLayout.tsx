import type { CSSProperties, ReactNode } from 'react';
import { Main, type LayoutBrand, type ViewProps } from '@pterodactyl/sdk/theme';
import { useContent } from '../content';
import { useLook, type Spot } from '../look';
import Alerts from '../shell/Alerts';
import { World } from '../world/World';
import { t } from '../lang';

const rows = { t: 'justify-start', m: 'justify-center', b: 'justify-end' };
const columns = { l: 'items-start text-start', c: 'items-center text-center', r: 'items-end text-end' };
/** Puts something at one of nine places of its box. */
const at = (spot: Spot) => `${rows[spot[0] as 't']} ${columns[spot[1] as 'l']}`;

/** What a sign-in page looks like. The designer shows it too, with a form that does nothing, and moves what has a data-piece. */
export function SignInScene({ brand, children }: { brand: LayoutBrand; children: ReactNode }) {
    const look = useLook();
    const links = useContent().links.filter((link) => link.place === 'signin');
    const side = look.signin === 'side';
    const { signinForm: form, signinWords } = look;
    const title = look.signinTitle || brand.name;
    // On the same place one would lie over the other, so the words stand above the form then.
    const spot = signinWords === 'none' ? null : signinWords === 'form' || (!side && signinWords === form) ? 'form' : signinWords;
    const words = spot && (
        <div data-piece='words' className={`roost-signin-words flex max-w-2xl min-w-0 flex-col gap-3 wrap-anywhere ${spot === 'form' ? 'items-center pb-3 text-center' : columns[spot[1] as 'l']}`} data-plate={look.signinPlate && spot !== 'form' ? '' : undefined}>
            {brand.logoUrl && <img src={brand.logoUrl} alt={brand.name} className='roost-logo' />}
            <p className='roost-signin-title font-bold text-balance' style={{ '--letters': Math.max(8, ...String(title).split(/\s+/).map((word) => word.length)) } as CSSProperties}>{title}</p>
            {look.signinText && <p className='max-w-md'>{look.signinText}</p>}
        </div>
    );
    const picture = (
        <div className='roost-signin-picture absolute inset-0 -z-10' aria-hidden>
            {!look.signinPicture && <World scene={look.signinWorld} seed={brand.name} mood={look.signinMood} width={side ? 640 : 1100} />}
        </div>
    );

    return (
        <div className={`roost roost-signin relative isolate flex min-h-full flex-1 flex-col ${side ? (form[1] === 'l' ? 'lg:flex-row-reverse' : 'lg:flex-row') : ''}`} data-signin={look.signin}>
            <div className='roost-back' aria-hidden />
            {side ? (
                <section data-field='words' className={`relative isolate flex min-h-64 flex-col overflow-hidden p-6 lg:w-(--roost-signin-split,56%) lg:p-10 ${spot && spot !== 'form' ? at(spot) : ''}`}>
                    {picture}
                    {spot !== 'form' && words}
                </section>
            ) : (
                <>
                    {picture}
                    {spot && spot !== 'form' && (
                        <div data-field='words' className={`flex flex-col p-6 pb-0 lg:pointer-events-none lg:absolute lg:inset-0 lg:p-12 ${at(spot)}`}>
                            {words}
                        </div>
                    )}
                </>
            )}
            <div data-field='form' className={`flex flex-1 flex-col p-6 lg:p-12 max-lg:items-center ${side ? `${rows[form[0] as 't']} items-center` : at(form).replace(/text-\w+/, '')}`}>
                <div data-piece='form' className='roost-signin-form w-full space-y-4' data-bare={side && look.signinFace === 'bare' ? '' : undefined}>
                    {spot === 'form' && words}
                    <Alerts places={['signin']} />
                    {children}
                    {links.length > 0 && (
                        <nav aria-label={t('Links')} className={`flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm ${side ? '' : 'roost-plate px-4 py-2.5'}`}>
                            {links.map(({ label, url }) => (
                                <a key={label + url} href={url} className='text-muted-foreground transition-colors hover:text-foreground'>
                                    {label}
                                </a>
                            ))}
                        </nav>
                    )}
                </div>
            </div>
        </div>
    );
}

/** The frame of the sign-in pages. Import nothing from '@pterodactyl/sdk' here, so it shows at once. */
export default function SignInLayout({ model, children }: ViewProps<'layout.auth'>) {
    return (
        <Main className='flex min-h-dvh flex-col'>
            <SignInScene brand={model.brand}>{children}</SignInScene>
        </Main>
    );
}
