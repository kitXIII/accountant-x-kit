import { useQueryClient } from '@tanstack/react-query'
import {
  getListEntriesQueryKey,
  useCancelEntry,
  useCreateEntry,
  useListAccountEntries,
  useListEntries,
  useUpdateEntry,
} from '../api/generated/entries/entries'
import { getListAccountsQueryKey, useListAccounts } from '../api/generated/accounts/accounts'
import { useListExpenseCategories } from '../api/generated/expense-categories/expense-categories'
import { useListIncomeSources } from '../api/generated/income-sources/income-sources'
import type { CreateEntryBody, UpdateEntryBody } from '../api/generated/model'

export type OperationValues = CreateEntryBody

export function useOperations(accountId?: number, expenseCategoryId?: number, incomeSourceId?: number) {
  const queryClient = useQueryClient()
  const accountsQuery = useListAccounts()
  const categoriesQuery = useListExpenseCategories()
  const sourcesQuery = useListIncomeSources()
  const isAccountHistory = accountId !== undefined && expenseCategoryId === undefined && incomeSourceId === undefined
  const accountEntriesQuery = useListAccountEntries(accountId ?? 0, { query: { enabled: isAccountHistory } })
  const entriesQuery = useListEntries(
    {
      account_id: accountId,
      expense_category_id: expenseCategoryId,
      income_source_id: incomeSourceId,
    },
    { query: { enabled: !isAccountHistory } },
  )
  const createMutation = useCreateEntry()
  const cancelMutation = useCancelEntry()
  const updateMutation = useUpdateEntry()

  const invalidateOperationQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() }),
      queryClient.invalidateQueries({
        predicate: ({ queryKey }) =>
          typeof queryKey[0] === 'string' &&
          queryKey[0].startsWith('/api/v1/accounts/') &&
          queryKey[0].endsWith('/entries'),
      }),
    ])
  }

  const saveEntry = async (id: number | null, values: OperationValues) => {
    if (id === null) {
      await createMutation.mutateAsync({ data: values })
    } else {
      const updateValues: UpdateEntryBody = values
      await updateMutation.mutateAsync({ id, data: updateValues })
    }

    await invalidateOperationQueries()
  }

  const deleteEntry = async (id: number) => {
    await cancelMutation.mutateAsync({ id })
    await invalidateOperationQueries()
  }

  const categories = categoriesQuery.data?.status === 200 ? categoriesQuery.data.data.expense_categories : []
  const sources = sourcesQuery.data?.status === 200 ? sourcesQuery.data.data.income_sources : []
  const accounts = accountsQuery.data?.status === 200 ? accountsQuery.data.data.accounts : []
  const entryData = isAccountHistory ? accountEntriesQuery.data : entriesQuery.data
  const entries = entryData?.status === 200 ? entryData.data.entries : []
  const entriesPending = isAccountHistory ? accountEntriesQuery.isPending : entriesQuery.isPending
  const entriesError = isAccountHistory ? accountEntriesQuery.isError : entriesQuery.isError

  return {
    accounts,
    categories,
    entries,
    sources,
    isLoading: accountsQuery.isPending || categoriesQuery.isPending || sourcesQuery.isPending || entriesPending,
    hasError:
      accountsQuery.isError ||
      categoriesQuery.isError ||
      sourcesQuery.isError ||
      entriesError ||
      (accountsQuery.data?.status !== undefined && accountsQuery.data.status !== 200) ||
      (categoriesQuery.data?.status !== undefined && categoriesQuery.data.status !== 200) ||
      (sourcesQuery.data?.status !== undefined && sourcesQuery.data.status !== 200) ||
      (entryData?.status !== undefined && entryData.status !== 200),
    isSaving: createMutation.isPending || updateMutation.isPending || cancelMutation.isPending,
    cancelEntry: deleteEntry,
    deleteEntry,
    saveEntry,
  }
}
