import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Anchor, Button, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { useCreateRegistration } from '../api/generated/authentication/authentication'
import { ApiError } from '../api/client'
import { AuthCard } from '../components/AuthCard'
import { apiErrorMessage, apiFieldError } from '../utils/authErrors'
import { minimumPasswordLength } from '../utils/constants'
import { t } from '../i18n'

export function RegistrationPage() {
  const navigate = useNavigate()
  const registration = useCreateRegistration()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [formError, setFormError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
    setFormError('')
    if (password.length < minimumPasswordLength) return
    if (password !== passwordConfirmation) return

    registration.mutate(
      { data: { email: email.trim(), password, password_confirmation: passwordConfirmation } },
      {
        onSuccess: () => navigate('/check-email', { state: { email: email.trim() } }),
        onError: (error) => {
          if (error instanceof ApiError && error.status === 422) {
            setFormError('')
          } else {
            setFormError(apiErrorMessage(error, t('registration.error')))
          }
        },
      },
    )
  }

  const emailError = apiFieldError(registration.error, 'email')
  const passwordError = apiFieldError(registration.error, 'password')
  const confirmationError = apiFieldError(registration.error, 'password_confirmation')
  const passwordTooShort = submitted && password.length < minimumPasswordLength
  const passwordsMismatch = submitted && password !== passwordConfirmation

  return (
    <AuthCard eyebrow={t('registration.eyebrow')} title={t('registration.title')}>
      <form onSubmit={submit} noValidate>
        <Stack gap="md">
          <TextInput
            autoComplete="email"
            error={emailError}
            label="Email"
            onChange={(event) => setEmail(event.target.value)}
            required
            withAsterisk={false}
            type="email"
            value={email}
          />
          <PasswordInput
            autoComplete="new-password"
            description={t('registration.password_hint', { min: minimumPasswordLength })}
            error={
              passwordTooShort ? t('validation.password_too_short', { min: minimumPasswordLength }) : passwordError
            }
            label={t('registration.password_label')}
            onChange={(event) => setPassword(event.target.value)}
            required
            withAsterisk={false}
            value={password}
          />
          <PasswordInput
            autoComplete="new-password"
            error={confirmationError}
            label={t('registration.password_repeat')}
            onChange={(event) => setPasswordConfirmation(event.target.value)}
            required
            withAsterisk={false}
            value={passwordConfirmation}
          />
          {passwordsMismatch && (
            <Alert color="red" role="alert">
              {t('validation.passwords_mismatch')}
            </Alert>
          )}
          {formError && (
            <Alert color="red" role="alert">
              {formError}
            </Alert>
          )}
          <Button loading={registration.isPending} type="submit">
            {registration.isPending ? t('registration.submitting') : t('registration.submit')}
          </Button>
        </Stack>
      </form>
      <Text size="sm" ta="center">
        {t('registration.login_prompt')}{' '}
        <Anchor component={Link} to="/login">
          {t('registration.login_link')}
        </Anchor>
      </Text>
    </AuthCard>
  )
}
