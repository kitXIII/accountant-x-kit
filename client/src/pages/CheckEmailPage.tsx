import { Link, useLocation } from 'react-router-dom'
import { AuthCard } from '../components/AuthCard'
import { ResendConfirmation } from '../components/ResendConfirmation'

export function CheckEmailPage() {
  const location = useLocation()
  const initialEmail = (location.state as { email?: string } | null)?.email ?? ''

  return (
    <AuthCard eyebrow="Почти готово" title="Проверьте почту">
      <p className="copy">
        Мы отправили ссылку для подтверждения{initialEmail ? ` на ${initialEmail}` : ''}. Откройте письмо и подтвердите
        адрес.
      </p>
      <ResendConfirmation initialEmail={initialEmail} />
      <p className="form-alternative">
        <Link to="/login">Вернуться ко входу</Link>
      </p>
    </AuthCard>
  )
}
