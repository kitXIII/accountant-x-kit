import { useQueryClient } from '@tanstack/react-query'
import {
  getListAccountsQueryKey,
  getListArchivedAccountsQueryKey,
  useArchiveAccount,
  useDeleteAccount,
} from '../api/generated/accounts/accounts'

export function useAccountLifecycle() {
  const queryClient = useQueryClient()
  const archiveMutation = useArchiveAccount()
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

  const deleteAccount = async (id: number) => {
    await deleteMutation.mutateAsync({ id })
    await invalidateAccountLists()
  }

  return {
    archiveAccount,
    deleteAccount,
    isArchiving: archiveMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
