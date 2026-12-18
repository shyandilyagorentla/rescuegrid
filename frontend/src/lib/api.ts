import axios from 'axios'

export const TOKEN_KEY = 'rescuegrid.access_token'

export const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY)

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }

  return config
})

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; detail?: string }
      | undefined

    if (typeof data?.message === 'string') {
      return data.message
    }

    if (typeof data?.detail === 'string') {
      return data.detail
    }

    if (error.response?.status === 401) {
      return 'Invalid credentials or expired session.'
    }

    if (error.response?.status === 409) {
      return 'This account or record already exists.'
    }

    if (error.response?.status === 400) {
      return 'Please check the information you entered.'
    }

    if (!error.response) {
      return 'Cannot connect to RescueGrid. Check the backend server.'
    }
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}
