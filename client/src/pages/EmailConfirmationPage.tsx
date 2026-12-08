import { useNavigate } from 'react-router-dom'
import { Alert, Button, Stack, Text } from '@mantine/core'
import { useConfirmEmail } from '../api/generated/authentication/authentication'
import { ApiError } from '../api/client'
import { AuthCard } from '../components/AuthCard'
import { apiErrorMessage } from '../utils/authErrors'

export function EmailConfirmationPage({ token }: { token: string }) {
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
      <Stack gap="md">
        <Text>Нажмите кнопку, чтобы подтвердить адрес электронной почты и завершить регистрацию.</Text>
        {confirmation.error && (
          <Alert color="red" role="alert">
            {apiErrorMessage(confirmation.error, 'Не удалось подтвердить email. Попробуйте ещё раз.')}
          </Alert>
        )}
        <Button loading={confirmation.isPending} onClick={confirm} type="button">
          {confirmation.isPending ? 'Подтверждаем…' : 'Подтвердить email'}
        </Button>
      </Stack>
    </AuthCard>
  )
}
