import axios from 'axios'
import { paths } from '../routes/paths'

export const api = axios.create({
  baseURL: `${(import.meta as ImportMeta & { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || 'http://localhost:3000'}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.endsWith('/auth/login') &&
      !error.config?.url?.endsWith('/auth/me')
    ) {
      window.location.replace(paths.login)
    }

    return Promise.reject(error)
  },
)
