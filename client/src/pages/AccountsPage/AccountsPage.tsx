import { useState, type FormEvent } from 'react'
import { Alert, Anchor, Button, Group, Paper, Select, Stack, Text, TextInput, Title } from '@mantine/core'
import { Link } from 'react-router-dom'
import { useListAccounts, useListArchivedAccounts } from '../../api/generated/accounts/accounts'
import { ApiError } from '../../api/client'
import type { ListAccounts200AccountsItemKind } from '../../api/generated/model'
import { AuthCard } from '../../components/AuthCard'
import { useAccountLifecycle } from '../../hooks/useAccountLifecycle'
import { useCreateAccount } from '../../hooks/useCreateAccount'
import { apiErrorMessage } from '../../utils/authErrors'
import { formatMoney, parseMoneyToCents } from '../../utils/money'
import { t } from '../../i18n'

export function AccountsPage() {
  const list = useListAccounts()
  const archivedList = useListArchivedAccounts()
  const { createAccount, isPending: isCreating, error: createError } = useCreateAccount()
  const { archiveAccount, unarchiveAccount, deleteAccount, isArchiving, isUnarchiving, isDeleting } =
    useAccountLifecycle()

  const [name, setName] = useState('')
  const [kind, setKind] = useState<ListAccounts200AccountsItemKind>('money')
  const [balance, setBalance] = useState('')
  const [balanceTouched, setBalanceTouched] = useState(false)
  const [lifecycleError, setLifecycleError] = useState('')

  const initialBalanceCents = parseMoneyToCents(balance)
  const balanceInvalid = balanceTouched && initialBalanceCents === null

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBalanceTouched(true)
    if (initialBalanceCents === null) return

    createAccount({ kind, name: name.trim(), initial_balance_cents: initialBalanceCents }, () => {
      setName('')
      setBalance('')
      setBalanceTouched(false)
    })
  }

  const data = list.data?.status === 200 ? list.data.data : undefined
  const archivedData = archivedList.data?.status === 200 ? archivedList.data.data : undefined

  const archive = async (accountId: number) => {
    setLifecycleError('')
    try {
      await archiveAccount(accountId)
    } catch {
      setLifecycleError(t('accounts.archive_error'))
    }
  }

  const unarchive = async (accountId: number) => {
    setLifecycleError('')
    try {
      await unarchiveAccount(accountId)
    } catch {
      setLifecycleError(t('accounts.unarchive_error'))
    }
  }

  const remove = async (accountId: number, accountName: string) => {
    if (!window.confirm(t('accounts.delete_confirmation', { name: accountName }))) return

    setLifecycleError('')
    try {
      await deleteAccount(accountId)
    } catch (error) {
      setLifecycleError(error instanceof ApiError && error.status === 409 ? error.message : t('accounts.delete_error'))
    }
  }

  return (
    <AuthCard eyebrow={t('accounts.eyebrow')} title={t('accounts.title')}>
      <form onSubmit={submit}>
        <Stack gap="md">
          <TextInput
            label={t('accounts.name_label')}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
            withAsterisk={false}
          />
          <Select
            data={[
              { value: 'money', label: t('accounts.kind_money') },
              { value: 'credit', label: t('accounts.kind_credit') },
            ]}
            label={t('accounts.kind_label')}
            onChange={(value) => setKind((value as ListAccounts200AccountsItemKind) ?? 'money')}
            value={kind}
          />
          <TextInput
            error={balanceInvalid ? t('accounts.balance_invalid') : undefined}
            inputMode="decimal"
            label={t('accounts.initial_balance_label')}
            onChange={(event) => setBalance(event.target.value)}
            onBlur={() => setBalanceTouched(true)}
            required
            value={balance}
            withAsterisk={false}
          />
          {createError != null && (
            <Alert color="red" role="alert">
              {apiErrorMessage(createError, t('accounts.create_error'))}
            </Alert>
          )}
          <Button loading={isCreating} type="submit">
            {isCreating ? t('accounts.submitting') : t('accounts.submit')}
          </Button>
        </Stack>
      </form>

      {list.isPending && <Text mt="md">{t('accounts.loading')}</Text>}
      {list.isError && (
        <Alert color="red" mt="md" role="alert">
          {t('accounts.list_error')}
        </Alert>
      )}
      {archivedList.isError && (
        <Alert color="red" mt="md" role="alert">
          {t('accounts.list_error')}
        </Alert>
      )}
      {lifecycleError && (
        <Alert color="red" mt="md" role="alert">
          {lifecycleError}
        </Alert>
      )}

      {data && (
        <Stack mt="md" gap="xs">
          <Group justify="space-between">
            <Text fw={600}>{t('accounts.total_balance')}</Text>
            <Text fw={600}>{formatMoney(data.total_balance_cents)}</Text>
          </Group>
          {data.accounts.length === 0 ? (
            <Text c="dimmed">{t('accounts.empty')}</Text>
          ) : (
            data.accounts.map((account) => (
              <Paper key={account.id} aria-label={account.name} role="group" withBorder p="sm">
                <Group justify="space-between" wrap="wrap">
                  <Anchor component={Link} m={0} size="sm" to={`/operations?accountId=${account.id}`}>
                    {account.name}
                  </Anchor>
                  <Text c={account.balance_cents < 0 ? 'red' : undefined} m={0} size="sm">
                    {formatMoney(account.balance_cents)}
                  </Text>
                  <Group gap="xs">
                    <Button disabled={isArchiving || isDeleting} onClick={() => archive(account.id)} size="xs">
                      {t('accounts.archive_action', { name: account.name })}
                    </Button>
                    <Button
                      color="red"
                      disabled={isArchiving || isDeleting}
                      onClick={() => remove(account.id, account.name)}
                      size="xs"
                      variant="subtle"
                    >
                      {t('accounts.delete_action', { name: account.name })}
                    </Button>
                  </Group>
                </Group>
              </Paper>
            ))
          )}
        </Stack>
      )}

      <Stack mt="xl" gap="xs">
        <Title order={2} size="h4">
          {t('accounts.archived_title')}
        </Title>
        {archivedList.isPending && <Text>{t('accounts.loading')}</Text>}
        {archivedData?.accounts.length === 0 && <Text c="dimmed">{t('accounts.archived_empty')}</Text>}
        {archivedData?.accounts.map((account) => (
          <Group key={account.id} justify="space-between" wrap="nowrap">
            <Anchor component={Link} m={0} size="sm" to={`/operations?accountId=${account.id}`}>
              {account.name}
            </Anchor>
            <Group gap="xs" wrap="nowrap">
              <Text c="dimmed" m={0} size="sm">
                {formatMoney(account.balance_cents)}
              </Text>
              <Button
                disabled={isArchiving || isUnarchiving || isDeleting}
                onClick={() => unarchive(account.id)}
                size="xs"
                variant="subtle"
              >
                {t('accounts.unarchive_action', { name: account.name })}
              </Button>
            </Group>
          </Group>
        ))}
      </Stack>
    </AuthCard>
  )
}
