import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

export interface IurImport {
  id: string
  fileName: string
  sourceDevice: string
  fileSize: number
  status: string
  errorMessage: string | null
  invoiceId: string | null
  receivedAt: string
  parsedData: { records: Array<{ type: string; raw: string }> } | null
  extractedData: {
    invoice?: Record<string, string | number | null | undefined> & {
      invoiceNo?: string | null
      clientPrice?: number | null
      baseFare?: number | null
      ticketNo?: string | null
      pnr?: string | null
      route?: string | null
      class?: string | null
      passengerName?: string | null
      passengerType?: string | null
      passportNo?: string | null
      contactNo?: string | null
      passengerEmail?: string | null
      dateOfBirth?: string | null
      passportIssueDate?: string | null
      passportExpiryDate?: string | null
      journeyDate?: string | null
      returnDate?: string | null
      travelSegment?: string | null
      ticketingRemarks?: string | null
      taxesCommission?: number | null
      aitTax?: number | null
      commission?: number | null
      calculatedCommission?: number | null
      purchaseCost?: number | null
      netCommission?: number | null
      discount?: number | null
      extraFee?: number | null
      profit?: number | null
    }
    passenger?: { name?: string | null }
    ticket?: { number?: string | null; currency?: string | null; baseAmount?: number | null; airline?: string | null }
    itinerary?: Array<{
      origin?: string | null
      destination?: string | null
      bookingClass?: string | null
      date?: string | null
    }>
    bookingReference?: string
  } | null
}

export interface IurImportsPage {
  items: IurImport[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export function useIurImports(page = 1, limit = 20) {
  return useQuery({
    queryKey: ['iur-imports', page, limit],
    queryFn: () => requestData<IurImportsPage>(api.get('/iur/imports', { params: { page, limit } })),
  })
}

export function useAllIurImports() {
  return useQuery({
    queryKey: ['iur-imports', 'all'],
    queryFn: async () => {
      const firstPage = await requestData<IurImportsPage>(api.get('/iur/imports', { params: { page: 1, limit: 100 } }))
      const pages = await Promise.all(
        Array.from({ length: Math.max(firstPage.pagination.totalPages - 1, 0) }, (_, index) =>
          requestData<IurImportsPage>(
            api.get('/iur/imports', { params: { page: index + 2, limit: 100 } }),
          ),
        ),
      )
      return [firstPage, ...pages].flatMap((page) => page.items)
    },
  })
}

export function useIurSuggestions() {
  return useQuery({
    queryKey: ['iur-suggestions'],
    queryFn: () => requestData<{ suggestions: Record<string, string[]> }>(api.get('/iur/suggestions')),
  })
}

export function useIurImportByTicket() {
  return useMutation({
    mutationFn: (ticketNumber: string) =>
      requestData<IurImport>(api.get(`/iur/imports/by-ticket/${encodeURIComponent(ticketNumber.trim())}`)),
  })
}

export function useUploadIurFile() {
  return useMutation({
    mutationFn: (input: { fileName: string; sourceDevice: string; content: string }) =>
      requestData<{ duplicate: boolean }>(api.post('/iur/import', input)),
  })
}

export function useInvalidateIurImports() {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: ['iur-imports'], refetchType: 'none' })
}
