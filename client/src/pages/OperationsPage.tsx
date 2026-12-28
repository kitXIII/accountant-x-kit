import { useState } from 'react'
import { ActionIcon, Alert, Button, Group, Popover, Select, Stack, Table, Text, Title } from '@mantine/core'
import { useSearchParams } from 'react-router-dom'
import type { EditableOperation, OperationOption } from '../components/OperationModal'
import { OperationModal } from '../components/OperationModal'
import { useOperations } from '../hooks/useOperations'
import { t, type TranslationKey } from '../i18n'
import { formatMoney } from '../utils/money'
import { updateOperationFilters } from '../utils/operationFilters'

export function OperationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const accountId = readId(searchParams.get('accountId'))
  const categoryId = readId(searchParams.get('categoryId'))
  const sourceId = readId(searchParams.get('sourceId'))
  const { accounts, categories, entries, hasError, isLoading, isSaving, cancelEntry, deleteEntry, saveEntry, sources } =
    useOperations(accountId, categoryId, sourceId)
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
  const accountFilterOptions = [{ value: 'all', label: t('operations.all_accounts') }, ...accountOptions]
  const categoryFilterOptions: OperationOption[] = [
    { value: 'all', label: t('operations.all_categories') },
    ...categories.map((category) => ({
      value: String(category.id),
      label: category.archived_at === null ? category.name : `${category.name} (${t('operations.archived_item')})`,
    })),
  ]
  const sourceFilterOptions: OperationOption[] = [
    { value: 'all', label: t('operations.all_sources') },
    ...sources.map((source) => ({
      value: String(source.id),
      label: source.archived_at === null ? source.name : `${source.name} (${t('operations.archived_item')})`,
    })),
  ]
  const selectedAccount = accounts.find((account) => account.id === accountId)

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
      description: entry.description ?? null,
      expense_category_id: entry.expense_category_id,
      income_source_id: entry.income_source_id,
      transfer_account_id: entry.transfer_account_id,
    })
    setModalOpened(true)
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

      <Group align="end" grow>
        <Select
          data={accountFilterOptions}
          label={t('operations.account_filter')}
          onChange={(value) => setSearchParams((current) => updateOperationFilters(current, 'accountId', value))}
          value={accountId === undefined ? 'all' : String(accountId)}
        />
        <Select
          data={categoryFilterOptions}
          label={t('operations.category_filter')}
          onChange={(value) => setSearchParams((current) => updateOperationFilters(current, 'categoryId', value))}
          value={categoryId === undefined ? 'all' : String(categoryId)}
        />
        <Select
          data={sourceFilterOptions}
          label={t('operations.source_filter')}
          onChange={(value) => setSearchParams((current) => updateOperationFilters(current, 'sourceId', value))}
          value={sourceId === undefined ? 'all' : String(sourceId)}
        />
      </Group>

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

      {!isLoading && !hasError && entries.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <Table miw={920} striped withRowBorders highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('operations.date_column')}</Table.Th>
                <Table.Th>{t('operations.operation_column')}</Table.Th>
                <Table.Th>{t('operations.account_column')}</Table.Th>
                <Table.Th>{t('operations.classification_column')}</Table.Th>
                <Table.Th ta="right">{t('operations.amount_column')}</Table.Th>
                <Table.Th>{t('operations.actions_column')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {entries.map((entry) => {
                const title = operationTitle(entry.kind)
                const classification =
                  entry.kind === 'expense'
                    ? entry.expense_category_name
                    : entry.kind === 'income'
                      ? entry.income_source_name
                      : entry.kind === 'transfer'
                        ? t('operations.transfer')
                        : t('operations.initial_balance')
                const accountLabel =
                  entry.kind === 'transfer' && entry.transfer_account_name
                    ? `${entry.account_name} → ${entry.transfer_account_name}`
                    : entry.account_name
                const sign = entry.kind === 'expense' ? '−' : entry.kind === 'income' ? '+' : ''
                const isEditable = entry.kind !== 'initial_balance'

                return (
                  <Table.Tr key={entry.id}>
                    <Table.Td>{entry.occurred_on}</Table.Td>
                    <Table.Td>{t(title)}</Table.Td>
                    <Table.Td>{accountLabel}</Table.Td>
                    <Table.Td>{classification ?? t('operations.uncategorized')}</Table.Td>
                    <Table.Td ta="right">
                      <Text
                        c={entry.kind === 'expense' ? 'red' : entry.kind === 'income' ? 'green' : undefined}
                        fw={600}
                        span
                      >
                        {entry.kind === 'transfer'
                          ? selectedAccount?.id === entry.account_id
                            ? '−'
                            : selectedAccount
                              ? '+'
                              : ''
                          : sign}
                        {formatMoney(entry.amount_cents)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4} wrap="nowrap">
                        {isEditable && (
                          <ActionIcon
                            aria-label={t('operations.edit')}
                            onClick={() => openEditOperation(entry)}
                            variant="subtle"
                          >
                            ✎
                          </ActionIcon>
                        )}
                        {entry.description?.trim() && (
                          <Popover position="bottom-end" withArrow>
                            <Popover.Target>
                              <ActionIcon aria-label={t('operations.show_description')} variant="subtle">
                                i
                              </ActionIcon>
                            </Popover.Target>
                            <Popover.Dropdown maw={320}>
                              <Text>{entry.description}</Text>
                            </Popover.Dropdown>
                          </Popover>
                        )}
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                )
              })}
            </Table.Tbody>
          </Table>
        </div>
      )}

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

function readId(value: string | null): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined
}

function operationTitle(kind: string): TranslationKey {
  if (kind === 'expense') return 'operations.kind_expense'
  if (kind === 'income') return 'operations.kind_income'
  if (kind === 'transfer') return 'operations.kind_transfer'
  return 'operations.initial_balance'
}
