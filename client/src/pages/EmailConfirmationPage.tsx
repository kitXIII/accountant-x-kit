import { useNavigate } from 'react-router-dom'
import { Alert, Button, Stack, Text } from '@mantine/core'
import { useConfirmEmail } from '../api/generated/authentication/authentication'
import { ApiError } from '../api/client'
import { AuthCard } from '../components/AuthCard'
import { apiErrorMessage } from '../utils/authErrors'
import { t } from '../i18n'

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
    <AuthCard eyebrow={t('confirmation.eyebrow')} title={t('confirmation.title')}>
      <Stack gap="md">
        <Text>{t('confirmation.description')}</Text>
        {confirmation.error && (
          <Alert color="red" role="alert">
            {apiErrorMessage(confirmation.error, t('confirmation.error'))}
          </Alert>
        )}
        <Button loading={confirmation.isPending} onClick={confirm} type="button">
          {confirmation.isPending ? t('confirmation.submitting') : t('confirmation.submit')}
        </Button>
      </Stack>
    </AuthCard>
  )
}
