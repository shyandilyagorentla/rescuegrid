import api from './api'

import type {
  CreateIncidentRequest,
  IncidentResponse,
  IncidentStatusHistoryResponse,
} from '../types/incident'

export async function getMyIncidents(): Promise<
  IncidentResponse[]
> {
  const response = await api.get<IncidentResponse[]>(
    '/incidents/my',
  )

  return response.data
}

export async function createIncident(
  request: CreateIncidentRequest,
): Promise<IncidentResponse> {
  const response = await api.post<IncidentResponse>(
    '/incidents',
    request,
  )

  return response.data
}

export async function getIncidentHistory(
  incidentId: number,
): Promise<IncidentStatusHistoryResponse[]> {
  const response = await api.get<
    IncidentStatusHistoryResponse[]
  >(`/incidents/${incidentId}/history`)

  return response.data
}
