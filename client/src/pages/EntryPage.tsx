import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Button, Stack, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { EmailConfirmationPage } from './EmailConfirmationPage'
import { EmailChangeConfirmationPage } from './EmailChangeConfirmationPage'
import { t } from '../i18n'

export function EntryPage({ user }: { user?: GetSession200User }) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const confirmationResult = (location.state as { confirmationResult?: string } | null)?.confirmationResult
  const token = searchParams.get('email_confirmation_token')
  const emailChangeToken = searchParams.get('email_change_token')

  if (confirmationResult === 'success') {
    return (
      <AuthCard eyebrow={t('confirmation.eyebrow')} title={t('entry.confirmed_title')}>
        <Stack gap="md">
          <Text>{t('entry.confirmed_text')}</Text>
          <Button component={Link} replace state={{ confirmationResult: 'success' }} to="/login">
            {t('entry.confirmed_link')}
          </Button>
        </Stack>
      </AuthCard>
    )
  }

  if (confirmationResult === 'invalid') {
    return (
      <AuthCard eyebrow={t('confirmation.eyebrow')} title={t('entry.invalid_title')}>
        <Stack gap="md">
          <Text>{t('entry.invalid_text')}</Text>
          <Button component={Link} replace state={{ confirmationResult: 'invalid' }} to="/login">
            {t('entry.invalid_link')}
          </Button>
        </Stack>
      </AuthCard>
    )
  }

  if (token) return <EmailConfirmationPage token={token} />
  if (emailChangeToken) return <EmailChangeConfirmationPage token={emailChangeToken} user={user} />
  return <Navigate to={user ? '/home' : '/login'} replace />
}
