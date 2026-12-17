import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Refund } from '../types'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

export interface RefundInput {
  invoiceId: string
  amount: number
  method: 'CASH' | 'BANK'
  bankChannel?: string
  refundDate: string
  reason?: string
  remarks?: string
  paymentId?: string
}

export function useRefunds() {
  return useQuery({
    queryKey: ['refunds'],
    queryFn: () => requestData<Refund[]>(api.get('/refunds')),
  })
}

export function useCreateRefund() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ invoiceId, ...input }: RefundInput) =>
      requestData<Refund>(api.post(`/refunds/invoice/${invoiceId}`, input)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['refunds'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['sales-reports'] }),
      ])
    },
  })
}
