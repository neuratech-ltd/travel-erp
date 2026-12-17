import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Client } from '../../backend/modules/client/client.services'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

const clientsKey = ['clients'] as const

export interface ClientInput {
  name: string
  email: string
  passportNumber?: string
  phone?: string
  address?: string
}

export function useClients() {
  return useQuery({
    queryKey: clientsKey,
    queryFn: () => requestData<Client[]>(api.get('/clients')),
  })
}

export function useClient(id?: string) {
  return useQuery({
    queryKey: [...clientsKey, id],
    queryFn: () => requestData<Client>(api.get(`/clients/${id}`)),
    enabled: Boolean(id),
  })
}

export function useCreateClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ClientInput) => requestData<Client>(api.post('/clients', input)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientsKey }),
  })
}

export function useUpdateClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ClientInput }) =>
      requestData<Client>(api.put(`/clients/${id}`, input)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientsKey }),
  })
}

export function useDeleteClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => requestData<unknown>(api.delete(`/clients/${id}`)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientsKey }),
  })
}
