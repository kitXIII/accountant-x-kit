import { useState, type FormEvent } from 'react'
import { Alert, Button, Group, TextInput } from '@mantine/core'
import { apiErrorMessage } from '../utils/authErrors'
import { t } from '../i18n'

type ResendMutation = {
  mutate: (variables: { data: { email: string } }, options?: { onSuccess?: () => void }) => void
  isPending: boolean
  error: unknown
}

export function ResendConfirmation({ initialEmail, resend }: { initialEmail: string; resend: ResendMutation }) {
  const [email, setEmail] = useState(initialEmail)
  const [sent, setSent] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSent(false)
    resend.mutate({ data: { email: email.trim() } }, { onSuccess: () => setSent(true) })
  }

  return (
    <form onSubmit={submit}>
      <Group align="flex-end" wrap="nowrap">
        <TextInput
          autoComplete="email"
          flex={1}
          label={t('resend.label')}
          onChange={(event) => setEmail(event.target.value)}
          required
          withAsterisk={false}
          type="email"
          value={email}
        />
        <Button loading={resend.isPending} type="submit" variant="default">
          {t('resend.submit')}
        </Button>
      </Group>
      {sent && (
        <Alert color="green" mt="sm" role="status">
          {t('resend.sent')}
        </Alert>
      )}
      {resend.error != null ? (
        <Alert color="red" mt="sm" role="alert">
          {apiErrorMessage(resend.error, t('resend.error'))}
        </Alert>
      ) : null}
    </form>
  )
}
