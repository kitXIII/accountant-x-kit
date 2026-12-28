import { useState, type FormEvent } from 'react'
import { Alert, Button, Group, Modal, Stack, TextInput } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { ApiError } from '../api/client'
import { t } from '../i18n'
import { apiErrorMessage, apiFieldError } from '../utils/authErrors'

type Props = {
  onClose: () => void
  requestEmailChange: (email: string) => Promise<unknown>
  requestPending: boolean
  requestError: unknown
}

export function EmailChangeModal({ onClose, requestEmailChange, requestPending, requestError }: Props) {
  const isMobile = useMediaQuery('(max-width: 48em)')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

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
    <Modal centered fullScreen={isMobile} onClose={onClose} opened title={t('email_change.request_title')}>
      <form onSubmit={submit}>
        <Stack gap="md">
          {sent && (
            <Alert color="green" role="status">
              {t('email_change.request_sent')}
            </Alert>
          )}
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
          <Group justify="end">
            <Button onClick={onClose} type="button" variant="default">
              {t('email_change.cancel')}
            </Button>
            <Button loading={requestPending} type="submit">
              {requestPending ? t('email_change.request_submitting') : t('email_change.request_submit')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
