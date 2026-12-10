import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Anchor, Button, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { useCreateEmailConfirmation } from '../api/generated/authentication/authentication'
import { AuthCard } from '../components/AuthCard'
import { ResendConfirmation } from '../components/ResendConfirmation'
import { useSignIn } from '../hooks/useSignIn'
import { apiErrorMessage } from '../utils/authErrors'
import { getReturnTo } from '../utils/returnTo'
import { t } from '../i18n'

function LoginResend({ initialEmail }: { initialEmail: string }) {
  const resend = useCreateEmailConfirmation()
  return <ResendConfirmation initialEmail={initialEmail} resend={resend} />
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, isPending, error } = useSignIn()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showResend, setShowResend] = useState(false)
  const returnTo = getReturnTo(location.state) ?? '/home'

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    signIn(email.trim(), password, () => navigate(returnTo, { replace: true }))
  }

  const confirmationNotice = (location.state as { confirmationResult?: string } | null)?.confirmationResult

  return (
    <AuthCard eyebrow={t('login.eyebrow')} title={t('login.title')}>
      {confirmationNotice === 'success' && (
        <Alert color="green" role="status">
          {t('login.confirmed_notice')}
        </Alert>
      )}
      {confirmationNotice === 'invalid' && (
        <Alert color="red" role="alert">
          {t('login.invalid_notice')}
        </Alert>
      )}
      <form onSubmit={submit}>
        <Stack gap="md">
          <TextInput
            autoComplete="email"
            label="Email"
            onChange={(event) => setEmail(event.target.value)}
            required
            withAsterisk={false}
            type="email"
            value={email}
          />
          <PasswordInput
            autoComplete="current-password"
            label={t('login.password_label')}
            onChange={(event) => setPassword(event.target.value)}
            required
            withAsterisk={false}
            value={password}
          />
          {error && (
            <Alert color="red" role="alert">
              {apiErrorMessage(error, t('login.error'))}
            </Alert>
          )}
          <Button loading={isPending} type="submit">
            {isPending ? t('login.submitting') : t('login.submit')}
          </Button>
        </Stack>
      </form>
      <Stack gap="xs">
        <Anchor component="button" onClick={() => setShowResend((current) => !current)} size="sm" type="button">
          {t('login.resend_toggle')}
        </Anchor>
        {showResend && <LoginResend initialEmail={email} />}
      </Stack>
      <Text size="sm" ta="center">
        {t('login.register_prompt')}{' '}
        <Anchor component={Link} to="/register">
          {t('login.register_link')}
        </Anchor>
      </Text>
    </AuthCard>
  )
}
