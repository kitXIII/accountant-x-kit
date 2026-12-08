import { Alert, Box, Button, Group, Stack, Text } from '@mantine/core'
import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { useSignOut } from '../hooks/useSignOut'
import { apiErrorMessage } from '../utils/authErrors'

export function HomePage({ user }: { user: GetSession200User }) {
  const { signOut, isPending, error } = useSignOut()

  return (
    <AuthCard eyebrow="Личный кабинет" title="Вы вошли">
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
            Роль
          </Text>
          <Text component="dd" fw={500} m={0} size="sm">
            {user.role}
          </Text>
        </Group>
      </Stack>
      {user.role === 'admin' && (
        <Button component="a" href="/admin" variant="default">
          Открыть админку
        </Button>
      )}
      {error != null ? (
        <Alert color="red" role="alert">
          {apiErrorMessage(error, 'Не удалось завершить сеанс.')}
        </Alert>
      ) : null}
      <Box>
        <Button loading={isPending} onClick={signOut} type="button">
          {isPending ? 'Выходим…' : 'Выйти'}
        </Button>
      </Box>
    </AuthCard>
  )
}
