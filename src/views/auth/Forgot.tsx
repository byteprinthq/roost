import { Button, PanelLink } from '@pterodactyl/sdk';
import type { ViewProps } from '@pterodactyl/sdk/theme';
import { AuthForm, Field, quietLink } from './Form';
import { t } from '../../lang';

export default function Forgot({ model }: ViewProps<'page.auth.password'>) {
    const { Captcha } = model;

    return (
        <AuthForm title={t('New password')} submit={model.submit}>
            <Field field={model.fields.email} label={t('Email')} help={t('We send a link to this address.')} />
            {Captcha && <Captcha />}
            <Button type='submit' size='xlarge' disabled={!model.canSubmit} isLoading={model.submitting}>
                {t('Send the link')}
            </Button>
            <p className='text-center'>
                <PanelLink destination={model.login} className={quietLink}>
                    {t('Back to sign in')}
                </PanelLink>
            </p>
        </AuthForm>
    );
}
