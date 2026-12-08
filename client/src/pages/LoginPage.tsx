import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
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
        <p className="form-success" role="status">
          Email подтверждён. Теперь войдите в аккаунт.
        </p>
      )}
      {confirmationNotice === 'invalid' && (
        <p className="form-error" role="alert">
          Ссылка недействительна или устарела. Запросите новое письмо подтверждения.
        </p>
      )}
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="login-email">Email</label>
        <input
          autoComplete="email"
          id="login-email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
        <label htmlFor="login-password">Пароль</label>
        <input
          autoComplete="current-password"
          id="login-password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
        {login.error && (
          <p className="form-error" role="alert">
            {apiErrorMessage(login.error, 'Неверный адрес или пароль.')}
          </p>
        )}
        <button className="button button-primary" disabled={login.isPending} type="submit">
          {login.isPending ? 'Входим…' : 'Войти'}
        </button>
      </form>
      <div className="form-links">
        <button className="text-button" onClick={() => setShowResend((current) => !current)} type="button">
          Не пришло письмо? Отправить повторно
        </button>
        {showResend && <ResendConfirmation initialEmail={email} />}
      </div>
      <p className="form-alternative">
        Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </p>
    </AuthCard>
  )
}
