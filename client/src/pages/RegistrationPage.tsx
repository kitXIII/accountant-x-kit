import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="field-error" role="alert">
      {children}
    </p>
  )
}
