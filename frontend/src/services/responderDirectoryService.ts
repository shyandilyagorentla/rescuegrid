import api from './api'

export interface ResponderSummaryResponse {
  id: number
  fullName: string
}

export async function getAvailableResponders(): Promise<
  ResponderSummaryResponse[]
> {
  const response = await api.get<ResponderSummaryResponse[]>(
    '/coordinator/responders',
  )

  return response.data
}
