import { useMutation } from '@tanstack/react-query'
import { api } from '../lib/api'

export function useAiChat() {
  return useMutation({
    mutationFn: async (message: string) => {
      const { data } = await api.post<{ success: boolean; text?: string; message?: string }>('/ai/chat', { message })
      if (!data.success || !data.text) {
        throw new Error(data.message || 'Failed to generate response')
      }
      return data.text
    },
  })
}
