import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, Stack, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { useEmailChange } from '../hooks/useEmailChange'
import { t } from '../i18n'
import { apiErrorMessage } from '../utils/authErrors'

export function EmailChangeConfirmationPage({ token, user }: { token: string; user?: GetSession200User }) {
  const navigate = useNavigate()
  const { confirmEmailChange, confirmationPending, confirmationError } = useEmailChange()
  const loginReturnTo = {
    pathname: '/',
    search: `?email_change_token=${encodeURIComponent(token)}`,
  }

  const confirm = async () => {
    try {
      await confirmEmailChange(token)
      navigate('/home', { replace: true, state: { emailChangeResult: 'success' } })
    } catch {
      // Ошибка отображается из состояния мутации.
    }
  }

  return (
    <AuthCard eyebrow={t('email_change.eyebrow')} title={t('email_change.confirm_title')}>
      <Stack gap="md">
        <Text>{user ? t('email_change.confirm_description') : t('email_change.login_required')}</Text>
        {!user ? (
          <Button component={Link} replace state={{ from: loginReturnTo }} to="/login">
            {t('email_change.login_continue')}
          </Button>
        ) : (
          <>
            {confirmationError && (
              <Alert color="red" role="alert">
                {apiErrorMessage(confirmationError, t('email_change.confirm_error'))}
              </Alert>
            )}
            <Button loading={confirmationPending} onClick={confirm} type="button">
              {confirmationPending ? t('email_change.confirm_submitting') : t('email_change.confirm_submit')}
            </Button>
            {confirmationError && (
              <Button component={Link} to="/email-change" variant="default">
                {t('email_change.retry_request')}
              </Button>
            )}
          </>
        )}
      </Stack>
    </AuthCard>
  )
}
