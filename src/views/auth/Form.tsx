import { useId, type FormEvent, type ReactNode } from 'react';
import { Input, Label, type FieldModel } from '@pterodactyl/sdk';

export const quietLink = 'cursor-pointer text-sm text-muted-foreground no-underline transition-colors hover:text-foreground';

/** The box of every sign-in page. The panel owns the request, the captcha and where it leads. */
export function AuthForm({ title, submit, children }: { title: string; submit: () => void; children: ReactNode }) {
    const send = (event: FormEvent) => {
        event.preventDefault();
        submit();
    };

    return (
        <form onSubmit={send} className='roost-box space-y-5 p-6'>
            <h1 className='text-xl font-bold'>{title}</h1>
            {children}
        </form>
    );
}

export function Field({ field, label, help, autoFocus }: { field: FieldModel; label: string; help?: string; autoFocus?: boolean }) {
    const id = useId();
    const words = field.error ?? help;

    return (
        <div className='space-y-1.5'>
            <Label htmlFor={id}>{label}</Label>
            <Input {...field.fieldProps} id={id} autoFocus={autoFocus} $hasError={field.error !== null} aria-invalid={field.error !== null || undefined} aria-describedby={words ? `${id}-help` : undefined} />
            {words && (
                <p id={`${id}-help`} className={field.error ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                    {words}
                </p>
            )}
        </div>
    );
}
