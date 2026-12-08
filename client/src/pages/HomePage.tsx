import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { useSignOut } from '../hooks/useSignOut'
import { apiErrorMessage } from '../utils/authErrors'

export function HomePage({ user }: { user: GetSession200User }) {
  const { signOut, isPending, error } = useSignOut()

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
      {error != null ? (
        <p className="form-error" role="alert">
          {apiErrorMessage(error, 'Не удалось завершить сеанс.')}
        </p>
      ) : null}
      <button className="button button-primary" disabled={isPending} onClick={signOut} type="button">
        {isPending ? 'Выходим…' : 'Выйти'}
      </button>
    </AuthCard>
  )
}
