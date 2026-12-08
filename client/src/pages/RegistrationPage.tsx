import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Anchor, Button, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { useCreateRegistration } from '../api/generated/authentication/authentication'
import { ApiError } from '../api/client'
import { AuthCard } from '../components/AuthCard'
import { apiErrorMessage, apiFieldError } from '../utils/authErrors'
import { minimumPasswordLength } from '../utils/constants'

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
            setFormError(apiErrorMessage(error, 'Не удалось создать аккаунт. Попробуйте ещё раз.'))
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
    <AuthCard eyebrow="Создать аккаунт" title="Регистрация">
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
            description={`Не менее ${minimumPasswordLength} символов.`}
            error={
              passwordTooShort ? `Пароль должен содержать не менее ${minimumPasswordLength} символов.` : passwordError
            }
            label="Пароль"
            onChange={(event) => setPassword(event.target.value)}
            required
            withAsterisk={false}
            value={password}
          />
          <PasswordInput
            autoComplete="new-password"
            error={confirmationError}
            label="Повторите пароль"
            onChange={(event) => setPasswordConfirmation(event.target.value)}
            required
            withAsterisk={false}
            value={passwordConfirmation}
          />
          {passwordsMismatch && (
            <Alert color="red" role="alert">
              Пароли не совпадают.
            </Alert>
          )}
          {formError && (
            <Alert color="red" role="alert">
              {formError}
            </Alert>
          )}
          <Button loading={registration.isPending} type="submit">
            {registration.isPending ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
          </Button>
        </Stack>
      </form>
      <Text size="sm" ta="center">
        Уже есть аккаунт?{' '}
        <Anchor component={Link} to="/login">
          Войти
        </Anchor>
      </Text>
    </AuthCard>
  )
}
