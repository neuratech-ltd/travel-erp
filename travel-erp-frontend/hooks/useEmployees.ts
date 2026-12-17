import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Employee } from '../../backend/modules/employee/employee.services'
import { api } from '../lib/api'
import { requestData } from './apiResponse'

const employeesKey = ['employees'] as const

export interface EmployeeInput {
  name: string
  email?: string
  designation?: string
  department: string
  phone?: string
  joiningDate?: string
  status: 'ACTIVE' | 'INACTIVE'
}

export function useEmployees() {
  return useQuery({
    queryKey: employeesKey,
    queryFn: () => requestData<Employee[]>(api.get('/employees')),
  })
}

export function useEmployee(id?: string) {
  return useQuery({
    queryKey: [...employeesKey, id],
    queryFn: () => requestData<Employee>(api.get(`/employees/${id}`)),
    enabled: Boolean(id),
  })
}

export function useCreateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EmployeeInput) => requestData<Employee>(api.post('/employees', input)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: employeesKey }),
  })
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: EmployeeInput }) =>
      requestData<Employee>(api.put(`/employees/${id}`, input)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: employeesKey }),
  })
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => requestData<unknown>(api.delete(`/employees/${id}`)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: employeesKey }),
  })
}
