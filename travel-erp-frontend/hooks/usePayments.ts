import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

export interface PaymentInput {
  amount: number
  method: 'CASH' | 'BANK'
  bankChannel?: string
  receivedDate: string
  remarks?: string
}

export function usePayments() {
  return useQuery({
    queryKey: ['payments'],
    queryFn: () => requestData<unknown[]>(api.get('/payments')),
  })
}

export function useCreatePayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ invoiceId, ...input }: PaymentInput & { invoiceId: string }) =>
      requestData<unknown>(api.post(`/payments/invoice/${invoiceId}`, input)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['sales-reports'] }),
      ])
    },
  })
}
