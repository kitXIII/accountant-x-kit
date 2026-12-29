import { useState } from 'react'
import { ActionIcon, Alert, Button, Group, Popover, Stack, Table, Text, Title } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconPlus } from '@tabler/icons-react'
import { useSearchParams } from 'react-router-dom'
import type { EditableOperation, OperationOption } from '../../components/OperationModal'
import { OperationModal } from '../../components/OperationModal'
import { useOperations } from '../../hooks/useOperations'
import { t } from '../../i18n'
import { formatMoney } from '../../utils/money'
import { updateOperationFilters } from '../../utils/operationFilters'
import { FilterHeader } from './FilterHeader'
import { MOBILE_MEDIA_QUERY } from './constants'
import { formatShortDate, readId } from './helpers'

export function OperationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const accountId = readId(searchParams.get('accountId'))
  const categoryId = readId(searchParams.get('categoryId'))
  const sourceId = readId(searchParams.get('sourceId'))
  const { accounts, categories, entries, hasError, isLoading, isSaving, cancelEntry, deleteEntry, saveEntry, sources } =
    useOperations(accountId, categoryId, sourceId)
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY)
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
  const categoryFilterOptions: OperationOption[] = categories.map((category) => ({
    value: String(category.id),
    label: category.archived_at === null ? category.name : `${category.name} (${t('operations.archived_item')})`,
  }))
  const sourceFilterOptions: OperationOption[] = sources.map((source) => ({
    value: String(source.id),
    label: source.archived_at === null ? source.name : `${source.name} (${t('operations.archived_item')})`,
  }))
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
      <Group align="end">
        <Title order={1}>{t(selectedAccount ? 'operations.account_title' : 'operations.title')}</Title>
        <Button
          aria-label={isMobile ? t('operations.add') : undefined}
          disabled={isLoading || hasError || accounts.length === 0}
          ml="auto"
          onClick={openNewOperation}
        >
          {isMobile ? <IconPlus size={18} /> : t('operations.add')}
        </Button>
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
      {!isLoading && !hasError && (
        <div style={{ overflowX: 'auto' }}>
          <Table miw={920} striped withRowBorders highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('operations.date_column')}</Table.Th>
                <Table.Th>
                  <FilterHeader
                    allLabel={t('operations.all_accounts')}
                    label={t('operations.account_column')}
                    onChange={(value) =>
                      setSearchParams((current) => updateOperationFilters(current, 'accountId', value))
                    }
                    options={accountOptions}
                    value={accountId === undefined ? null : String(accountId)}
                  />
                </Table.Th>
                <Table.Th>
                  <FilterHeader
                    allLabel={t('operations.all_categories')}
                    label={t('operations.category_column')}
                    onChange={(value) =>
                      setSearchParams((current) => updateOperationFilters(current, 'categoryId', value))
                    }
                    options={categoryFilterOptions}
                    value={categoryId === undefined ? null : String(categoryId)}
                  />
                </Table.Th>
                <Table.Th>
                  <FilterHeader
                    allLabel={t('operations.all_sources')}
                    label={t('operations.source_column')}
                    onChange={(value) =>
                      setSearchParams((current) => updateOperationFilters(current, 'sourceId', value))
                    }
                    options={sourceFilterOptions}
                    value={sourceId === undefined ? null : String(sourceId)}
                  />
                </Table.Th>
                <Table.Th ta="right">{t('operations.amount_column')}</Table.Th>
                <Table.Th>{t('operations.actions_column')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {entries.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text c="dimmed">{t('operations.empty')}</Text>
                  </Table.Td>
                </Table.Tr>
              )}
              {entries.map((entry) => {
                const isTransferOrBalance = entry.kind === 'transfer' || entry.kind === 'initial_balance'
                const categoryText =
                  entry.kind === 'expense'
                    ? (entry.expense_category_name ?? t('operations.uncategorized'))
                    : entry.kind === 'transfer'
                      ? t('operations.transfer')
                      : entry.kind === 'initial_balance'
                        ? t('operations.initial_balance')
                        : null
                const sourceText =
                  entry.kind === 'income' ? (entry.income_source_name ?? t('operations.uncategorized_source')) : null
                const accountLabel =
                  entry.kind === 'transfer' && entry.transfer_account_name
                    ? `${entry.account_name} → ${entry.transfer_account_name}`
                    : entry.account_name
                const sign = entry.kind === 'expense' ? '−' : entry.kind === 'income' ? '+' : ''
                const isEditable = entry.kind !== 'initial_balance'

                return (
                  <Table.Tr key={entry.id}>
                    <Table.Td>{formatShortDate(entry.occurred_on)}</Table.Td>
                    <Table.Td>{accountLabel}</Table.Td>
                    <Table.Td>
                      <Text c={isTransferOrBalance ? 'dimmed' : undefined} span>
                        {categoryText ?? '—'}
                      </Text>
                    </Table.Td>
                    <Table.Td>{sourceText ?? '—'}</Table.Td>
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
