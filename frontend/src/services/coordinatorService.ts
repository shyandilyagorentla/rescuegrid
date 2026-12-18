import api from './api'

import type {
  IncidentPageResponse,
  IncidentResponse,
  IncidentStatusHistoryResponse,
} from '../types/incident'

import type {
  CoordinatorIncidentFilters,
  IncidentReviewDecision,
  IncidentReviewAuditResponse,
  ReviewIncidentRequest,
} from '../types/coordinator'

import type {
  AssignIncidentRequest,
  IncidentAssignmentResponse,
} from '../types/assignment'

const BASE_PATH = '/coordinator/incidents'

export async function getCoordinatorIncidents(
  filters: CoordinatorIncidentFilters = {},
): Promise<IncidentPageResponse> {
  const response = await api.get<IncidentPageResponse>(
    BASE_PATH,
    {
      params: {
        page: filters.page ?? 0,
        size: filters.size ?? 20,
        status: filters.status,
      },
    },
  )

  return response.data
}

export async function reviewIncident(
  incidentId: number,
  decision: IncidentReviewDecision,
): Promise<IncidentResponse> {
  const request: ReviewIncidentRequest = {
    decision,
  }

  const response = await api.patch<IncidentResponse>(
    `${BASE_PATH}/${incidentId}/review`,
    request,
  )

  return response.data
}

export async function getIncidentReviewHistory(
  incidentId: number,
): Promise<IncidentReviewAuditResponse[]> {
  const response = await api.get<
    IncidentReviewAuditResponse[]
  >(`${BASE_PATH}/${incidentId}/reviews`)

  return response.data
}

export async function assignIncident(
  incidentId: number,
  responderId: number,
): Promise<IncidentAssignmentResponse> {
  const request: AssignIncidentRequest = {
    responderId,
  }

  const response = await api.post<
    IncidentAssignmentResponse
  >(`${BASE_PATH}/${incidentId}/assign`, request)

  return response.data
}

export async function getIncidentAssignment(
  incidentId: number,
): Promise<IncidentAssignmentResponse> {
  const response = await api.get<
    IncidentAssignmentResponse
  >(`${BASE_PATH}/${incidentId}/assignment`)

  return response.data
}

export async function closeIncident(
  incidentId: number,
): Promise<IncidentResponse> {
  const response = await api.patch<IncidentResponse>(
    `${BASE_PATH}/${incidentId}/close`,
  )

  return response.data
}

export async function getCoordinatorIncidentHistory(
  incidentId: number,
): Promise<IncidentStatusHistoryResponse[]> {
  const response = await api.get<
    IncidentStatusHistoryResponse[]
  >(`${BASE_PATH}/${incidentId}/history`)

  return response.data
}
