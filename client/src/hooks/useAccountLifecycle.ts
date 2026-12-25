import { useQueryClient } from '@tanstack/react-query'
import {
  getListAccountsQueryKey,
  getListArchivedAccountsQueryKey,
  useArchiveAccount,
  useDeleteAccount,
  useUnarchiveAccount,
} from '../api/generated/accounts/accounts'

export function useAccountLifecycle() {
  const queryClient = useQueryClient()
  const archiveMutation = useArchiveAccount()
  const unarchiveMutation = useUnarchiveAccount()
  const deleteMutation = useDeleteAccount()

  const invalidateAccountLists = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getListArchivedAccountsQueryKey() }),
    ])
  }

  const archiveAccount = async (id: number) => {
    await archiveMutation.mutateAsync({ id })
    await invalidateAccountLists()
  }

  const unarchiveAccount = async (id: number) => {
    await unarchiveMutation.mutateAsync({ id })
    await invalidateAccountLists()
  }

  const deleteAccount = async (id: number) => {
    await deleteMutation.mutateAsync({ id })
    await invalidateAccountLists()
  }

  return {
    archiveAccount,
    unarchiveAccount,
    deleteAccount,
    isArchiving: archiveMutation.isPending,
    isUnarchiving: unarchiveMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
