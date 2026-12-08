import { useNavigate } from 'react-router-dom'
import { useConfirmEmail } from '../api/generated/authentication/authentication'
import { ApiError } from '../api/client'
import { AuthCard } from '../components/AuthCard'
import { apiErrorMessage } from '../utils/authErrors'

export function EmailConfirmationPage({ token }: { token: string }) {
  const navigate = useNavigate()
  const confirmation = useConfirmEmail()

  const confirm = () => {
    confirmation.mutate(
      { data: { token } },
      {
        onSuccess: () => navigate('/', { replace: true, state: { confirmationResult: 'success' } }),
        onError: (error) => {
          if (error instanceof ApiError && error.status === 401) {
            navigate('/', { replace: true, state: { confirmationResult: 'invalid' } })
          }
        },
      },
    )
  }

  return (
    <AuthCard eyebrow="Подтверждение email" title="Подтвердите адрес">
      <p className="copy">Нажмите кнопку, чтобы подтвердить адрес электронной почты и завершить регистрацию.</p>
      {confirmation.error && (
        <p className="form-error" role="alert">
          {apiErrorMessage(confirmation.error, 'Не удалось подтвердить email. Попробуйте ещё раз.')}
        </p>
      )}
      <button className="button button-primary" disabled={confirmation.isPending} onClick={confirm} type="button">
        {confirmation.isPending ? 'Подтверждаем…' : 'Подтвердить email'}
      </button>
    </AuthCard>
  )
}
