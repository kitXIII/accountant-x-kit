import { useState } from 'react'
import { Alert, Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useLocation, useOutletContext } from 'react-router-dom'
import type { GetSession200User } from '../api/generated/model'
import { EmailChangeModal } from '../components/EmailChangeModal'
import { useEmailChange } from '../hooks/useEmailChange'
import { t } from '../i18n'

export function ProfilePage() {
  const { user } = useOutletContext<{ user: GetSession200User }>()
  const [emailChangeOpen, setEmailChangeOpen] = useState(false)
  const location = useLocation()
  const { requestEmailChange, requestPending, requestError, resetRequestError } = useEmailChange()
  const emailChangeResult = (location.state as { emailChangeResult?: string } | null)?.emailChangeResult

  const openEmailChange = () => setEmailChangeOpen(true)
  const closeEmailChange = () => {
    setEmailChangeOpen(false)
    resetRequestError()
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
        <Group align="flex-end" justify="space-between">
          <Stack gap="xs">
            <Text c="dimmed" size="sm">
              {t('profile.email_label')}
            </Text>
            <Text fw={600}>{user.email}</Text>
          </Stack>
          <Button onClick={openEmailChange} type="button" variant="outline">
            {t('email_change.change_link')}
          </Button>
        </Group>
      </Paper>
      {emailChangeOpen && (
        <EmailChangeModal
          onClose={closeEmailChange}
          requestEmailChange={requestEmailChange}
          requestError={requestError}
          requestPending={requestPending}
        />
      )}
    </Stack>
  )
}
