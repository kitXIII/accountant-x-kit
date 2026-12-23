import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { getGetSessionQueryKey, useDestroySession } from '../api/generated/authentication/authentication'

export function useSignOut() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const logout = useDestroySession()

  const signOut = () => {
    logout.mutate(undefined, {
      onSuccess: async () => {
        queryClient.setQueryData<null>(getGetSessionQueryKey(), null)
        await queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey() })
        navigate('/login', { replace: true })
      },
    })
  }

  return { signOut, isPending: logout.isPending, error: logout.error }
}
