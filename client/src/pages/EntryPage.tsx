import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Button, Stack, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { EmailConfirmationPage } from './EmailConfirmationPage'

export function EntryPage({ user }: { user?: GetSession200User }) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const confirmationResult = (location.state as { confirmationResult?: string } | null)?.confirmationResult
  const token = searchParams.get('email_confirmation_token')

  if (confirmationResult === 'success') {
    return (
      <AuthCard eyebrow="Подтверждение email" title="Адрес подтверждён">
        <Stack gap="md">
          <Text>Теперь можно войти в Accountant X.</Text>
          <Button component={Link} replace state={{ confirmationResult: 'success' }} to="/login">
            Перейти ко входу
          </Button>
        </Stack>
      </AuthCard>
    )
  }

  if (confirmationResult === 'invalid') {
    return (
      <AuthCard eyebrow="Подтверждение email" title="Ссылка недействительна">
        <Stack gap="md">
          <Text>Ссылка просрочена или уже использована. Войдите и запросите новое письмо подтверждения.</Text>
          <Button component={Link} replace state={{ confirmationResult: 'invalid' }} to="/login">
            Ко входу
          </Button>
        </Stack>
      </AuthCard>
    )
  }

  if (token) return <EmailConfirmationPage token={token} />
  return <Navigate to={user ? '/home' : '/login'} replace />
}
