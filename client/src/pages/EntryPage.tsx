import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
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
        <p className="copy">Теперь можно войти в Accountant X.</p>
        <Link
          className="button button-primary button-link"
          to="/login"
          replace
          state={{ confirmationResult: 'success' }}
        >
          Перейти ко входу
        </Link>
      </AuthCard>
    )
  }

  if (confirmationResult === 'invalid') {
    return (
      <AuthCard eyebrow="Подтверждение email" title="Ссылка недействительна">
        <p className="copy">Ссылка просрочена или уже использована. Войдите и запросите новое письмо подтверждения.</p>
        <Link
          className="button button-primary button-link"
          to="/login"
          replace
          state={{ confirmationResult: 'invalid' }}
        >
          Ко входу
        </Link>
      </AuthCard>
    )
  }

  if (token) return <EmailConfirmationPage token={token} />
  return <Navigate to={user ? '/home' : '/login'} replace />
}
