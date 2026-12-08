import { useState, type FormEvent } from 'react'
import { Alert, Button, Group, TextInput } from '@mantine/core'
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
    <form onSubmit={submit}>
      <Group align="flex-end" wrap="nowrap">
        <TextInput
          autoComplete="email"
          flex={1}
          label="Отправить ссылку ещё раз"
          onChange={(event) => setEmail(event.target.value)}
          required
          withAsterisk={false}
          type="email"
          value={email}
        />
        <Button loading={resend.isPending} type="submit" variant="default">
          Отправить
        </Button>
      </Group>
      {sent && (
        <Alert color="green" mt="sm" role="status">
          Если адрес можно подтвердить, письмо отправлено.
        </Alert>
      )}
      {resend.error && (
        <Alert color="red" mt="sm" role="alert">
          {apiErrorMessage(resend.error, 'Не удалось отправить письмо.')}
        </Alert>
      )}
    </form>
  )
}
