import { Button, PanelLink } from '@pterodactyl/sdk';
import { Slot, type ViewProps } from '@pterodactyl/sdk/theme';
import { useLook } from '../../look';
import { AuthForm, Field, quietLink } from './Form';
import { t } from '../../lang';

export default function Login({ model }: ViewProps<'page.auth.login'>) {
    const { fields, Captcha } = model;
    const { signinHello, signinButton } = useLook();

    return (
        <AuthForm title={signinHello || t('Sign in')} submit={model.submit}>
            <Field field={fields.username} label={t('Username or email')} />
            <Field field={fields.password} label={t('Password')} />
            {Captcha && <Captcha />}
            <Button type='submit' size='xlarge' disabled={!model.canSubmit} isLoading={model.submitting}>
                {signinButton || t('Sign in')}
            </Button>
            <Slot name='auth.login.form.after' data={model.route} />
            <p className='text-center'>
                <PanelLink destination={model.forgotPassword} className={quietLink}>
                    {t('Forgot your password?')}
                </PanelLink>
            </p>
        </AuthForm>
    );
}
