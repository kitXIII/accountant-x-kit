import { Link, useLocation } from 'react-router-dom'
import { Anchor, Stack, Text } from '@mantine/core'
import { useCreateEmailConfirmation } from '../api/generated/authentication/authentication'
import { AuthCard } from '../components/AuthCard'
import { ResendConfirmation } from '../components/ResendConfirmation'
import { t } from '../i18n'

export function CheckEmailPage() {
  const location = useLocation()
  const resend = useCreateEmailConfirmation()
  const initialEmail = (location.state as { email?: string } | null)?.email ?? ''

  return (
    <AuthCard eyebrow={t('check_email.eyebrow')} title={t('check_email.title')}>
      <Text>{initialEmail ? t('check_email.sent_to', { email: initialEmail }) : t('check_email.sent')}</Text>
      <Stack gap="md">
        <ResendConfirmation initialEmail={initialEmail} resend={resend} />
        <Text size="sm" ta="center">
          <Anchor component={Link} to="/login">
            {t('check_email.back_to_login')}
          </Anchor>
        </Text>
      </Stack>
    </AuthCard>
  )
}
