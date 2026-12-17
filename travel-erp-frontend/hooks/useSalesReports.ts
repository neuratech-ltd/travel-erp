import { useQuery } from '@tanstack/react-query'
import type { SalesReportRow } from '../types'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

export function useSalesReports() {
  return useQuery({
    queryKey: ['sales-reports'],
    queryFn: () => requestData<SalesReportRow[]>(api.get('/sales-reports')),
  })
}
