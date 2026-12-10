import { Link, useLocation } from 'react-router-dom'
import { Alert, Button, Group, Stack, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { t } from '../i18n'

export function HomePage({ user }: { user: GetSession200User }) {
  const location = useLocation()
  const emailChangeResult = (location.state as { emailChangeResult?: string } | null)?.emailChangeResult

  return (
    <AuthCard eyebrow={t('home.eyebrow')} title={t('home.title')}>
      {emailChangeResult === 'success' && (
        <Alert color="green" role="status">
          {t('email_change.confirm_success')}
        </Alert>
      )}
      <Stack component="dl" gap="xs" m={0}>
        <Group component="div" justify="space-between" wrap="nowrap">
          <Text c="dimmed" component="dt" m={0} size="sm">
            Email
          </Text>
          <Text component="dd" fw={500} m={0} size="sm">
            {user.email}
          </Text>
        </Group>
        <Group component="div" justify="space-between" wrap="nowrap">
          <Text c="dimmed" component="dt" m={0} size="sm">
            {t('home.role')}
          </Text>
          <Text component="dd" fw={500} m={0} size="sm">
            {user.role}
          </Text>
        </Group>
      </Stack>
      <Button component={Link} mt="md" to="/email-change" variant="default">
        {t('email_change.change_link')}
      </Button>
    </AuthCard>
  )
}
