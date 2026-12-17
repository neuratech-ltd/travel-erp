import axios from 'axios'
import type { AxiosResponse } from 'axios'

export function unwrapApiResponse<T>(payload: unknown): T {
  if (typeof payload === 'object' && payload !== null && 'success' in payload) {
    const response = payload as { success?: boolean; data?: unknown; message?: string }
    if (response.success === false) {
      throw new Error(response.message || 'The request failed')
    }
    if (response.success === true) {
      return response.data as T
    }
  }

  return payload as T
}

export async function requestData<T>(request: Promise<AxiosResponse<unknown>>): Promise<T> {
  const response = await request
  return unwrapApiResponse<T>(response.data)
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback
  }
  return error instanceof Error ? error.message : fallback
}
