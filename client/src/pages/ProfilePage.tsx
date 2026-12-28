import { useState, type FormEvent } from 'react'
import { Alert, Button, Paper, Stack, Text, TextInput, Title } from '@mantine/core'
import { useLocation } from 'react-router-dom'
import type { GetSession200User } from '../api/generated/model'
import { useEmailChange } from '../hooks/useEmailChange'
import { t } from '../i18n'
import { ApiError } from '../api/client'
import { apiErrorMessage, apiFieldError } from '../utils/authErrors'

export function ProfilePage({ user }: { user: GetSession200User }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const location = useLocation()
  const { requestEmailChange, requestPending, requestError } = useEmailChange()
  const emailChangeResult = (location.state as { emailChangeResult?: string } | null)?.emailChangeResult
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
    <Stack gap="lg">
      <Title order={1}>{t('profile.title')}</Title>
      {emailChangeResult === 'success' && (
        <Alert color="green" role="status">
          {t('email_change.confirm_success')}
        </Alert>
      )}
      <Paper withBorder p="lg" radius="md">
        <Stack gap="xs">
          <Text c="dimmed" size="sm">
            {t('profile.email_label')}
          </Text>
          <Text fw={600}>{user.email}</Text>
        </Stack>
      </Paper>
      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <Title order={2} size="h3">
            {t('email_change.request_title')}
          </Title>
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
                type="email"
                value={email}
                withAsterisk={false}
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
        </Stack>
      </Paper>
    </Stack>
  )
}
