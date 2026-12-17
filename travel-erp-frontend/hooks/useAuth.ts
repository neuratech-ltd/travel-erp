import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

export interface LoginInput {
  email: string
  password: string
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LoginInput) => requestData<unknown>(api.post('/auth/login', input)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['current-user'] }),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => requestData<unknown>(api.post('/auth/logout')),
    onSuccess: () => queryClient.removeQueries({ queryKey: ['current-user'] }),
  })
}

export function useCurrentUser() {
  return useQuery({
    queryKey: ['current-user'],
    queryFn: () => requestData<unknown>(api.get('/auth/me')),
  })
}
