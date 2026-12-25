import { useQueryClient } from '@tanstack/react-query'
import {
  getListIncomeSourcesQueryKey,
  useArchiveIncomeSource,
  useCreateIncomeSource,
  useListIncomeSources,
  useRenameIncomeSource,
  useUnarchiveIncomeSource,
} from '../api/generated/income-sources/income-sources'
import type { IncomeSource } from '../api/generated/model/incomeSource'
import { ManageItems, type ManageItemsLabels } from '../components/ManageItems'

const labels: ManageItemsLabels = {
  title: 'sources.title',
  description: 'sources.description',
  createLabel: 'sources.create_label',
  createPlaceholder: 'sources.create_placeholder',
  createSubmit: 'sources.create_submit',
  activeTitle: 'sources.active_title',
  archivedTitle: 'sources.archived_title',
  empty: 'sources.empty',
  archivedEmpty: 'sources.archived_empty',
  renameLabel: 'sources.rename_label',
  archiveLabel: 'sources.archive_label',
  unarchiveLabel: 'sources.unarchive_label',
  renameSubmit: 'sources.rename_submit',
  renameCancel: 'sources.rename_cancel',
  createError: 'sources.create_error',
  renameError: 'sources.rename_error',
  archiveError: 'sources.archive_error',
  unarchiveError: 'sources.unarchive_error',
  blank: 'sources.blank',
}

export function IncomeSourcesPage() {
  const queryClient = useQueryClient()
  const listQuery = useListIncomeSources()
  const create = useCreateIncomeSource()
  const rename = useRenameIncomeSource()
  const archive = useArchiveIncomeSource()
  const unarchive = useUnarchiveIncomeSource()

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListIncomeSourcesQueryKey() })

  const items = listQuery.data?.status === 200 ? listQuery.data.data.income_sources : []

  const onCreate = async (name: string) => {
    await create.mutateAsync({ data: { name } })
    await invalidate()
  }

  const onRename = async (item: IncomeSource, name: string) => {
    await rename.mutateAsync({ id: item.id, data: { name } })
    await invalidate()
  }

  const onArchive = async (item: IncomeSource) => {
    await archive.mutateAsync({ id: item.id })
    await invalidate()
  }

  const onUnarchive = async (item: IncomeSource) => {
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
