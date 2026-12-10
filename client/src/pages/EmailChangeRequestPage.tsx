import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert, Anchor, Button, Stack, TextInput } from '@mantine/core'
import { AuthCard } from '../components/AuthCard'
import { useEmailChange } from '../hooks/useEmailChange'
import { t } from '../i18n'
import { ApiError } from '../api/client'
import { apiErrorMessage, apiFieldError } from '../utils/authErrors'

export function EmailChangeRequestPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { requestEmailChange, requestPending, requestError } = useEmailChange()
  const emailError = apiFieldError(requestError, 'email')
  const requestErrorMessage =
    requestError && !emailError
      ? apiErrorMessage(
          requestError,
          requestError instanceof ApiError && requestError.status === 409
            ? t('email_change.unavailable')
            : t('email_change.request_error'),
        )
      : ''

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSent(false)

    try {
      await requestEmailChange(email.trim())
      setSent(true)
    } catch {
      // Ошибка отображается из состояния мутации.
    }
  }

  return (
    <AuthCard eyebrow={t('email_change.eyebrow')} title={t('email_change.request_title')}>
      <Stack gap="md">
        {sent && (
          <Alert color="green" role="status">
            {t('email_change.request_sent')}
          </Alert>
        )}
        <form onSubmit={submit}>
          <Stack gap="md">
            <TextInput
              autoComplete="email"
              error={emailError || undefined}
              label={t('email_change.new_email_label')}
              onChange={(event) => {
                setEmail(event.currentTarget.value)
                setSent(false)
              }}
              required
              withAsterisk={false}
              type="email"
              value={email}
            />
            {requestErrorMessage && (
              <Alert color="red" role="alert">
                {requestErrorMessage}
              </Alert>
            )}
            <Button loading={requestPending} type="submit">
              {requestPending ? t('email_change.request_submitting') : t('email_change.request_submit')}
            </Button>
          </Stack>
        </form>
        <Anchor component={Link} to="/home">
          {t('email_change.back_to_account')}
        </Anchor>
      </Stack>
    </AuthCard>
  )
}
