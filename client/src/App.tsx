import { useState, type FormEvent, type ReactNode } from 'react'
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  getGetSessionQueryKey,
  useConfirmEmail,
  useCreateEmailConfirmation,
  useCreateRegistration,
  useCreateSession,
  useDestroySession,
  useGetSession,
} from './api/generated/authentication/authentication'
import { ApiError } from './api/client'
import { apiErrorMessage, apiFieldError } from './utils/authErrors'
import { minimumPasswordLength } from './utils/constants'

function App() {
  return (
    <BrowserRouter>
      <AuthenticationRoutes />
    </BrowserRouter>
  )
}

function AuthenticationRoutes() {
  const sessionQuery = useGetSession()
  const location = useLocation()
  const user = sessionQuery.data?.status === 200 ? sessionQuery.data.data.user : undefined
  const isUnauthenticated = sessionQuery.error instanceof ApiError && sessionQuery.error.status === 401

  if (sessionQuery.isPending) {
    return (
      <main className="auth-page">
        <p className="status-message">Проверяем сессию…</p>
      </main>
    )
  }

  if (sessionQuery.isError && !isUnauthenticated) {
    return (
      <main className="auth-page">
        <p className="status-message" role="alert">
          Не удалось связаться с сервером. Попробуйте обновить страницу.
        </p>
      </main>
    )
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/">
          Accountant X
        </Link>
        {user && (
          <nav aria-label="Навигация">
            <Link to="/home">Личный кабинет</Link>
          </nav>
        )}
      </header>
      <main className="auth-page">
        <Routes>
          <Route path="/" element={<HomeRoute user={user} />} />
          <Route path="/register" element={user ? <Navigate to="/home" replace /> : <RegistrationPage />} />
          <Route path="/login" element={user ? <Navigate to="/home" replace /> : <LoginPage />} />
          <Route path="/check-email" element={<CheckEmailPage />} />
          <Route
            path="/home"
            element={
              user ? <HomePage user={user} /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="site-footer">Accountant X</footer>
    </div>
  )
}

function HomeRoute({ user }: { user?: { email: string; role: string } }) {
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

function AuthCard({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="auth-card">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children}
    </section>
  )
}

function RegistrationPage() {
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

  return (
    <AuthCard eyebrow="Создать аккаунт" title="Регистрация">
      <form className="auth-form" onSubmit={submit} noValidate>
        <label htmlFor="registration-email">Email</label>
        <input
          autoComplete="email"
          id="registration-email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
        {emailError && <FieldError>{emailError}</FieldError>}
        <label htmlFor="registration-password">Пароль</label>
        <input
          autoComplete="new-password"
          id="registration-password"
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
        <p className="field-hint">Не менее {minimumPasswordLength} символов.</p>
        {submitted && password.length < minimumPasswordLength && (
          <FieldError>Пароль должен содержать не менее {minimumPasswordLength} символов.</FieldError>
        )}
        {passwordError && <FieldError>{passwordError}</FieldError>}
        <label htmlFor="registration-password-confirmation">Повторите пароль</label>
        <input
          autoComplete="new-password"
          id="registration-password-confirmation"
          onChange={(event) => setPasswordConfirmation(event.target.value)}
          required
          type="password"
          value={passwordConfirmation}
        />
        {submitted && password !== passwordConfirmation && <FieldError>Пароли не совпадают.</FieldError>}
        {confirmationError && <FieldError>{confirmationError}</FieldError>}
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <button className="button button-primary" disabled={registration.isPending} type="submit">
          {registration.isPending ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
        </button>
      </form>
      <p className="form-alternative">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </AuthCard>
  )
}

function LoginPage() {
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

function CheckEmailPage() {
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

function ResendConfirmation({ initialEmail }: { initialEmail: string }) {
  const resend = useCreateEmailConfirmation()
  const [email, setEmail] = useState(initialEmail)
  const [sent, setSent] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSent(false)
    resend.mutate({ data: { email: email.trim() } }, { onSuccess: () => setSent(true) })
  }

  return (
    <form className="resend-form" onSubmit={submit}>
      <label htmlFor={`resend-email-${initialEmail || 'form'}`}>Отправить ссылку ещё раз</label>
      <div className="resend-controls">
        <input
          autoComplete="email"
          id={`resend-email-${initialEmail || 'form'}`}
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
        <button className="button button-secondary" disabled={resend.isPending} type="submit">
          Отправить
        </button>
      </div>
      {sent && (
        <p className="form-success" role="status">
          Если адрес можно подтвердить, письмо отправлено.
        </p>
      )}
      {resend.error && (
        <p className="form-error" role="alert">
          {apiErrorMessage(resend.error, 'Не удалось отправить письмо.')}
        </p>
      )}
    </form>
  )
}

function EmailConfirmationPage({ token }: { token: string }) {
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

function HomePage({ user }: { user: { email: string; role: string } }) {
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

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="field-error" role="alert">
      {children}
    </p>
  )
}

export default App
