import { Link, useLocation } from 'react-router-dom'
import { Alert, Button, Group, Stack, Text } from '@mantine/core'
import { useGetMonthlyOverview } from '../api/generated/overview/overview'
import type { GetSession200User } from '../api/generated/model'
import { AuthCard } from '../components/AuthCard'
import { t } from '../i18n'
import { formatMoney } from '../utils/money'

export function HomePage({ user }: { user: GetSession200User }) {
  const location = useLocation()
  const overviewQuery = useGetMonthlyOverview()
  const emailChangeResult = (location.state as { emailChangeResult?: string } | null)?.emailChangeResult
  const overview = overviewQuery.data?.status === 200 ? overviewQuery.data.data : undefined

  return (
    <AuthCard eyebrow={t('home.eyebrow')} title={t('home.title')}>
      {emailChangeResult === 'success' && (
        <Alert color="green" role="status">
          {t('email_change.confirm_success')}
        </Alert>
      )}
      {overviewQuery.isPending && <Text>{t('overview.loading')}</Text>}
      {(overviewQuery.isError || (overviewQuery.data && overviewQuery.data.status !== 200)) && (
        <Alert color="red" role="alert">
          {t('overview.error')}
        </Alert>
      )}
      {overview && (
        <Stack gap="xs">
          <Stack component="dl" gap="xs" m={0}>
            <Group component="div" justify="space-between" wrap="nowrap">
              <Text c="dimmed" component="dt" m={0} size="sm">
                {t('overview.total_balance')}
              </Text>
              <Text component="dd" fw={600} m={0}>
                {formatMoney(overview.total_balance_cents)}
              </Text>
            </Group>
            <Group component="div" justify="space-between" wrap="nowrap">
              <Text c="dimmed" component="dt" m={0} size="sm">
                {t('overview.month_cash_flow')}
              </Text>
              <Text c={overview.month_cash_flow_cents < 0 ? 'red' : undefined} component="dd" fw={600} m={0}>
                {formatMoney(overview.month_cash_flow_cents)}
              </Text>
            </Group>
          </Stack>
          {overview.accounts_count === 0 ? (
            <Alert color="blue">
              {t('overview.no_accounts')}
              <Button component={Link} display="block" mt="xs" to="/accounts" variant="light">
                {t('overview.add_account')}
              </Button>
            </Alert>
          ) : overview.operations_count === 0 ? (
            <Alert color="blue">
              {t('overview.no_operations')}
              <Button component={Link} display="block" mt="xs" to="/operations" variant="light">
                {t('overview.add_operation')}
              </Button>
            </Alert>
          ) : null}
        </Stack>
      )}
      <Stack component="dl" gap="xs" m={0}>
        <Group component="div" justify="space-between" wrap="nowrap">
          <Text c="dimmed" component="dt" m={0} size="sm">
            {t('home.email')}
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
