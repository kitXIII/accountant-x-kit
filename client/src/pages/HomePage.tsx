import { Group, Stack, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { t } from '../i18n'

export function HomePage({ user }: { user: GetSession200User }) {
  return (
    <AuthCard eyebrow={t('home.eyebrow')} title={t('home.title')}>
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
    </AuthCard>
  )
}
