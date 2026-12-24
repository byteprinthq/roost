import { Button, PanelLink } from '@pterodactyl/sdk';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { AuthForm, Field, quietLink } from './Form';
import { t } from '../../lang';

export default function Checkpoint({ model }: ViewProps<'page.auth.checkpoint'>) {
    const { recovery } = model;

    return (
        <AuthForm title={t('Is it you?')} submit={model.submit}>
            <Field
                field={model.fields.code}
                label={recovery ? t('Recovery code') : t('Code')}
                help={recovery ? t('One of the codes you were given when you turned on two-factor sign-in.') : t('The code your authenticator app shows now.')}
                autoFocus
            />
            <Button type='submit' size='xlarge' disabled={!model.canSubmit} isLoading={model.submitting}>
                {t('Continue')}
            </Button>
            <p className='flex flex-wrap justify-between gap-2'>
                <button type='button' onClick={model.toggleRecovery} className={quietLink}>
                    {recovery ? t('Use my device') : t('I lost my device')}
                </button>
                <PanelLink destination={model.login} className={quietLink}>
                    {t('Back to sign in')}
                </PanelLink>
            </p>
        </AuthForm>
    );
}
