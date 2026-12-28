import { useQueryClient } from '@tanstack/react-query'
import {
  getGetSessionQueryKey,
  useConfirmEmailChange,
  useCreateEmailChange,
} from '../api/generated/authentication/authentication'

export function useEmailChange() {
  const queryClient = useQueryClient()
  const request = useCreateEmailChange()
  const confirmation = useConfirmEmailChange()

  const requestEmailChange = (email: string) => request.mutateAsync({ data: { email } })

  const confirmEmailChange = async (token: string) => {
    const result = await confirmation.mutateAsync({ data: { token } })
    await queryClient.refetchQueries({ queryKey: getGetSessionQueryKey() })
    return result
  }

  return {
    requestEmailChange,
    confirmEmailChange,
    requestPending: request.isPending,
    requestError: request.error,
    resetRequestError: () => request.reset(),
    confirmationPending: confirmation.isPending,
    confirmationError: confirmation.error,
  }
}
