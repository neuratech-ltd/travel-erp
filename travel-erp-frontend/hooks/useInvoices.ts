import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Invoice } from '../types'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

const invoicesKey = ['invoices'] as const

type InvoicePayload = Record<string, unknown>

function useCreateInvoice(endpoint: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: InvoicePayload) => requestData<Invoice>(api.post(endpoint, payload)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: invoicesKey }),
        queryClient.invalidateQueries({ queryKey: ['sales-reports'] }),
      ])
    },
  })
}

export function useInvoices() {
  return useQuery({
    queryKey: invoicesKey,
    queryFn: () => requestData<Invoice[]>(api.get('/invoices')),
  })
}

export function useCreateAirTicketInvoice() {
  return useCreateInvoice('/invoices/air-ticket')
}

export function useCreateNonCommissionInvoice() {
  return useCreateInvoice('/invoices/non-commission')
}

export function useCreateReissueInvoice() {
  return useCreateInvoice('/invoices/reissue')
}

export function useCreateHotelInvoice() {
  return useCreateInvoice('/invoices/hotel')
}

export function useCreateVisaInvoice() {
  return useCreateInvoice('/invoices/visa')
}

export function useCreateTourPackageInvoice() {
  return useCreateInvoice('/invoices/tour-package')
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => requestData<unknown>(api.delete(`/invoices/${id}`)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: invoicesKey }),
        queryClient.invalidateQueries({ queryKey: ['sales-reports'] }),
      ])
    },
  })
}
