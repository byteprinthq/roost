import { Button, PanelLink } from '@pterodactyl/sdk';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { AuthForm, Field, quietLink } from './Form';
import { t } from '../../lang';

export default function Reset({ model }: ViewProps<'page.auth.passwordReset'>) {
    const { fields, Captcha } = model;

    return (
        <AuthForm title={t('Choose a new password')} submit={model.submit}>
            <p className='text-sm wrap-anywhere text-muted-foreground'>{t('For {{email}}', { email: model.email })}</p>
            <Field field={fields.password} label={t('New password')} help={t('At least 8 characters.')} />
            <Field field={fields.passwordConfirmation} label={t('The same again')} />
            {Captcha && <Captcha />}
            <Button type='submit' size='xlarge' disabled={!model.canSubmit} isLoading={model.submitting}>
                {t('Save password')}
            </Button>
            <p className='text-center'>
                <PanelLink destination={model.login} className={quietLink}>
                    {t('Back to sign in')}
                </PanelLink>
            </p>
        </AuthForm>
    );
}
