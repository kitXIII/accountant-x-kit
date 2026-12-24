import { useState } from 'react'
import { Alert, Button, Group, Paper, Select, Stack, Text, Title } from '@mantine/core'
import { useSearchParams } from 'react-router-dom'
import type { EditableOperation, OperationOption } from '../components/OperationModal'
import { OperationModal } from '../components/OperationModal'
import { useOperations } from '../hooks/useOperations'
import { t } from '../i18n'
import { formatMoney } from '../utils/money'

export function OperationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedAccountId = searchParams.get('accountId')
  const parsedAccountId = requestedAccountId ? Number(requestedAccountId) : undefined
  const accountId = parsedAccountId && Number.isSafeInteger(parsedAccountId) ? parsedAccountId : undefined
  const requestedCategoryId = searchParams.get('categoryId')
  const parsedCategoryId = requestedCategoryId ? Number(requestedCategoryId) : undefined
  const categoryId = parsedCategoryId && Number.isSafeInteger(parsedCategoryId) ? parsedCategoryId : undefined
  const { accounts, categories, entries, hasError, isLoading, isSaving, cancelEntry, deleteEntry, saveEntry, sources } =
    useOperations(accountId, categoryId)
  const [modalOpened, setModalOpened] = useState(false)
  const [editing, setEditing] = useState<EditableOperation>()

  const accountOptions: OperationOption[] = accounts.map((account) => ({
    value: String(account.id),
    label: account.name,
  }))
  const categoryOptions: OperationOption[] = categories
    .filter((category) => category.archived_at === null || category.id === editing?.expense_category_id)
    .map((category) => ({
      value: String(category.id),
      label: category.archived_at === null ? category.name : `${category.name} (${t('operations.archived_item')})`,
    }))
  const sourceOptions: OperationOption[] = sources
    .filter((source) => source.archived_at === null || source.id === editing?.income_source_id)
    .map((source) => ({
      value: String(source.id),
      label: source.archived_at === null ? source.name : `${source.name} (${t('operations.archived_item')})`,
    }))

  const openNewOperation = () => {
    setEditing(undefined)
    setModalOpened(true)
  }

  const openEditOperation = (entry: (typeof entries)[number]) => {
    if (entry.kind === 'initial_balance') return

    setEditing({
      id: entry.id,
      kind: entry.kind,
      account_id: entry.account_id,
      amount_cents: entry.amount_cents,
      occurred_on: entry.occurred_on,
      expense_category_id: entry.expense_category_id,
      income_source_id: entry.income_source_id,
      transfer_account_id: entry.transfer_account_id,
    })
    setModalOpened(true)
  }

  const accountOptionsWithAll = [{ value: 'all', label: t('operations.all_accounts') }, ...accountOptions]
  const categoryFilterOptions: OperationOption[] = [
    { value: 'all', label: t('operations.all_categories') },
    ...categories.map((category) => ({
      value: String(category.id),
      label: category.archived_at === null ? category.name : `${category.name} (${t('operations.archived_item')})`,
    })),
  ]
  const selectedAccount = accounts.find((account) => account.id === accountId)
  const updateFilter = (key: 'accountId' | 'categoryId', value: string | null) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value === 'all' || value === null) {
        next.delete(key)
      } else {
        next.set(key, value)
      }
      return next
    })
  }

  return (
    <Stack gap="md">
      <Group align="end" justify="space-between">
        <div>
          <Text c="dimmed" size="sm">
            {t('operations.eyebrow')}
          </Text>
          <Title order={1}>{t(selectedAccount ? 'operations.account_title' : 'operations.title')}</Title>
        </div>
        <Button disabled={isLoading || hasError || accounts.length === 0} onClick={openNewOperation}>
          {t('operations.add')}
        </Button>
      </Group>

      <Select
        data={accountOptionsWithAll}
        label={t('operations.account_filter')}
        onChange={(value) => updateFilter('accountId', value)}
        value={accountId === undefined ? 'all' : String(accountId)}
      />

      <Select
        data={categoryFilterOptions}
        label={t('operations.category_filter')}
        onChange={(value) => updateFilter('categoryId', value)}
        value={categoryId === undefined ? 'all' : String(categoryId)}
      />

      {selectedAccount && (
        <Group justify="space-between">
          <Text fw={600}>{selectedAccount.name}</Text>
          <Text fw={600}>{formatMoney(selectedAccount.balance_cents)}</Text>
        </Group>
      )}

      {isLoading && <Text>{t('operations.loading')}</Text>}
      {hasError && (
        <Alert color="red" role="alert">
          {t('operations.load_error')}
        </Alert>
      )}

      {!isLoading && !hasError && entries.length === 0 && <Text c="dimmed">{t('operations.empty')}</Text>}

      {entries.map((entry) => {
        const isEditable = entry.kind !== 'initial_balance'
        const description =
          entry.kind === 'expense'
            ? entry.expense_category_name
            : entry.kind === 'income'
              ? entry.income_source_name
              : entry.kind === 'initial_balance'
                ? t('operations.initial_balance')
                : t('operations.transfer')
        const sign = entry.kind === 'expense' ? '−' : entry.kind === 'income' ? '+' : ''

        return (
          <Paper key={entry.id} withBorder p="md" radius="md">
            <Group align="start" justify="space-between" wrap="nowrap">
              <Stack gap={4}>
                <Text fw={600}>{description ?? t('operations.uncategorized')}</Text>
                <Text c="dimmed" size="sm">
                  {entry.kind === 'transfer' && entry.transfer_account_name
                    ? `${entry.account_name} → ${entry.transfer_account_name}`
                    : entry.account_name}{' '}
                  · {entry.occurred_on}
                </Text>
              </Stack>
              <Stack align="end" gap={4}>
                <Text c={entry.kind === 'expense' ? 'red' : entry.kind === 'income' ? 'green' : undefined} fw={600}>
                  {entry.kind === 'transfer'
                    ? selectedAccount?.id === entry.account_id
                      ? '−'
                      : selectedAccount
                        ? '+'
                        : ''
                    : sign}
                  {formatMoney(entry.amount_cents)}
                </Text>
                {isEditable && (
                  <Button onClick={() => openEditOperation(entry)} size="xs" variant="subtle">
                    {t('operations.edit')}
                  </Button>
                )}
              </Stack>
            </Group>
          </Paper>
        )
      })}

      {modalOpened && (
        <OperationModal
          accounts={accountOptions}
          categories={categoryOptions}
          key={editing?.id ?? 'new'}
          onClose={() => {
            setModalOpened(false)
            setEditing(undefined)
          }}
          onCancelExpense={editing ? () => cancelEntry(editing.id) : undefined}
          onDeleteTransfer={editing?.kind === 'transfer' ? () => deleteEntry(editing.id) : undefined}
          onSave={(values) => saveEntry(editing?.id ?? null, values)}
          operation={editing}
          saving={isSaving}
          sources={sourceOptions}
        />
      )}
    </Stack>
  )
}
