import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { getGetSessionQueryKey, useDestroySession } from '../api/generated/authentication/authentication'
import { AuthCard } from '../components/AuthCard'
import { apiErrorMessage } from '../utils/authErrors'

export function HomePage({ user }: { user: { email: string; role: string } }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const logout = useDestroySession()

  const signOut = () => {
    logout.mutate(undefined, {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey() })
        navigate('/login', { replace: true })
      },
    })
  }

  return (
    <AuthCard eyebrow="Личный кабинет" title="Вы вошли">
      <dl className="account-details">
        <div>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Роль</dt>
          <dd>{user.role}</dd>
        </div>
      </dl>
      {user.role === 'admin' && (
        <a className="button button-secondary button-link" href="/admin">
          Открыть админку
        </a>
      )}
      {logout.error != null ? (
        <p className="form-error" role="alert">
          {apiErrorMessage(logout.error, 'Не удалось завершить сеанс.')}
        </p>
      ) : null}
      <button className="button button-primary" disabled={logout.isPending} onClick={signOut} type="button">
        {logout.isPending ? 'Выходим…' : 'Выйти'}
      </button>
    </AuthCard>
  )
}
