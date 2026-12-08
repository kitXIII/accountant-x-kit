import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Alert, Anchor, Button, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { getGetSessionQueryKey, useCreateSession } from '../api/generated/authentication/authentication'
import { AuthCard } from '../components/AuthCard'
import { ResendConfirmation } from '../components/ResendConfirmation'
import { apiErrorMessage } from '../utils/authErrors'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const login = useCreateSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showResend, setShowResend] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    login.mutate(
      { data: { email: email.trim(), password } },
      {
        onSuccess: async () => {
          await queryClient.refetchQueries({ queryKey: getGetSessionQueryKey() })
          navigate('/home', { replace: true })
        },
      },
    )
  }

  const confirmationNotice = (location.state as { confirmationResult?: string } | null)?.confirmationResult

  return (
    <AuthCard eyebrow="Рады видеть вас снова" title="Вход">
      {confirmationNotice === 'success' && (
        <Alert color="green" role="status">
          Email подтверждён. Теперь войдите в аккаунт.
        </Alert>
      )}
      {confirmationNotice === 'invalid' && (
        <Alert color="red" role="alert">
          Ссылка недействительна или устарела. Запросите новое письмо подтверждения.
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
            label="Пароль"
            onChange={(event) => setPassword(event.target.value)}
            required
            withAsterisk={false}
            value={password}
          />
          {login.error && (
            <Alert color="red" role="alert">
              {apiErrorMessage(login.error, 'Неверный адрес или пароль.')}
            </Alert>
          )}
          <Button loading={login.isPending} type="submit">
            {login.isPending ? 'Входим…' : 'Войти'}
          </Button>
        </Stack>
      </form>
      <Stack gap="xs">
        <Anchor component="button" onClick={() => setShowResend((current) => !current)} size="sm" type="button">
          Не пришло письмо? Отправить повторно
        </Anchor>
        {showResend && <ResendConfirmation initialEmail={email} />}
      </Stack>
      <Text size="sm" ta="center">
        Нет аккаунта?{' '}
        <Anchor component={Link} to="/register">
          Зарегистрироваться
        </Anchor>
      </Text>
    </AuthCard>
  )
}
