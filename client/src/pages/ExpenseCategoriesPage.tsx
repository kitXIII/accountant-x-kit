import { useQueryClient } from '@tanstack/react-query'
import {
  getListExpenseCategoriesQueryKey,
  useArchiveExpenseCategory,
  useCreateExpenseCategory,
  useListExpenseCategories,
  useRenameExpenseCategory,
  useUnarchiveExpenseCategory,
} from '../api/generated/expense-categories/expense-categories'
import type { ExpenseCategory } from '../api/generated/model/expenseCategory'
import { ManageItems, type ManageItemsLabels } from '../components/ManageItems'

const labels: ManageItemsLabels = {
  title: 'categories.title',
  description: 'categories.description',
  createLabel: 'categories.create_label',
  createPlaceholder: 'categories.create_placeholder',
  createSubmit: 'categories.create_submit',
  activeTitle: 'categories.active_title',
  archivedTitle: 'categories.archived_title',
  empty: 'categories.empty',
  archivedEmpty: 'categories.archived_empty',
  renameLabel: 'categories.rename_label',
  archiveLabel: 'categories.archive_label',
  unarchiveLabel: 'categories.unarchive_label',
  renameSubmit: 'categories.rename_submit',
  renameCancel: 'categories.rename_cancel',
  createError: 'categories.create_error',
  renameError: 'categories.rename_error',
  archiveError: 'categories.archive_error',
  unarchiveError: 'categories.unarchive_error',
  blank: 'categories.blank',
}

export function ExpenseCategoriesPage() {
  const queryClient = useQueryClient()
  const listQuery = useListExpenseCategories()
  const create = useCreateExpenseCategory()
  const rename = useRenameExpenseCategory()
  const archive = useArchiveExpenseCategory()
  const unarchive = useUnarchiveExpenseCategory()

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListExpenseCategoriesQueryKey() })

  const items = listQuery.data?.status === 200 ? listQuery.data.data.expense_categories : []

  const onCreate = async (name: string) => {
    await create.mutateAsync({ data: { name } })
    await invalidate()
  }

  const onRename = async (item: ExpenseCategory, name: string) => {
    await rename.mutateAsync({ id: item.id, data: { name } })
    await invalidate()
  }

  const onArchive = async (item: ExpenseCategory) => {
    await archive.mutateAsync({ id: item.id })
    await invalidate()
  }

  const onUnarchive = async (item: ExpenseCategory) => {
    await unarchive.mutateAsync({ id: item.id })
    await invalidate()
  }

  return (
    <ManageItems
      createPending={create.isPending}
      items={items}
      labels={labels}
      onArchive={onArchive}
      onCreate={onCreate}
      onRename={onRename}
      onUnarchive={onUnarchive}
    />
  )
}
