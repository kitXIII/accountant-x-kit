import { useState, type FormEvent } from 'react'
import { useCreateEmailConfirmation } from '../api/generated/authentication/authentication'
import { apiErrorMessage } from '../utils/authErrors'

export function ResendConfirmation({ initialEmail }: { initialEmail: string }) {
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
