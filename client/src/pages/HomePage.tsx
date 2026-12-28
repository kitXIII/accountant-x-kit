import { Link } from 'react-router-dom'
import { Alert, Anchor, Button, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { useGetMonthlyOverview } from '../api/generated/overview/overview'
import { useListAccounts } from '../api/generated/accounts/accounts'
import { t } from '../i18n'
import { formatMoney } from '../utils/money'

export function HomePage() {
  const overviewQuery = useGetMonthlyOverview()
  const accountsQuery = useListAccounts()
  const overview = overviewQuery.data?.status === 200 ? overviewQuery.data.data : undefined
  const accounts = accountsQuery.data?.status === 200 ? accountsQuery.data.data.accounts : []

  return (
    <Stack gap="xl">
      <Group align="end" justify="space-between">
        <div>
          <Text c="dimmed" fw={600} size="sm">
            {t('home.eyebrow')}
          </Text>
          <Title order={1}>{t('home.title')}</Title>
        </div>
        <Button component={Link} to="/operations">
          {t('overview.add_operation')}
        </Button>
      </Group>

      {overviewQuery.isPending && <Text>{t('overview.loading')}</Text>}
      {(overviewQuery.isError || (overviewQuery.data && overviewQuery.data.status !== 200)) && (
        <Alert color="red" role="alert">
          {t('overview.error')}
        </Alert>
      )}
      {overview && (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <SummaryCard label={t('overview.total_balance')} value={formatMoney(overview.total_balance_cents)} />
            <SummaryCard
              label={t('overview.month_cash_flow')}
              value={formatMoney(overview.month_cash_flow_cents)}
              valueColor={overview.month_cash_flow_cents < 0 ? 'red' : undefined}
            />
          </SimpleGrid>

          {overview.accounts_count === 0 ? (
            <Alert color="blue">
              {t('overview.no_accounts')}
              <Button component={Link} display="block" mt="xs" to="/settings/accounts" variant="light">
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
        </>
      )}

      <Paper withBorder p="lg" radius="md">
        <Stack gap="md">
          <Group justify="space-between">
            <Title order={2} size="h3">
              {t('home.accounts_title')}
            </Title>
            <Anchor component={Link} to="/settings/accounts">
              {t('home.manage_accounts')}
            </Anchor>
          </Group>
          {accountsQuery.isPending && <Text>{t('accounts.loading')}</Text>}
          {accountsQuery.isError && (
            <Alert color="red" role="alert">
              {t('accounts.list_error')}
            </Alert>
          )}
          {!accountsQuery.isPending && accounts.length === 0 && <Text c="dimmed">{t('accounts.empty')}</Text>}
          {accounts.map((account) => (
            <Group key={account.id} justify="space-between" wrap="nowrap">
              <Anchor component={Link} fw={500} to={`/operations?accountId=${account.id}`}>
                {account.name}
              </Anchor>
              <Text c={account.balance_cents < 0 ? 'red' : undefined} fw={600}>
                {formatMoney(account.balance_cents)}
              </Text>
            </Group>
          ))}
        </Stack>
      </Paper>
    </Stack>
  )
}

function SummaryCard({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <Paper aria-label={label} role="group" withBorder p="lg" radius="md">
      <Stack gap="xs">
        <Text c="dimmed" size="sm">
          {label}
        </Text>
        <Text c={valueColor} fw={700} size="xl">
          {value}
        </Text>
      </Stack>
    </Paper>
  )
}
