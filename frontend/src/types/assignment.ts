import type {
  IncidentSeverity,
  IncidentStatus,
} from './incident'

export interface AssignIncidentRequest {
  responderId: number
}

export interface IncidentAssignmentResponse {
  id: number
  incidentId: number
  incidentTitle: string
  locationText: string
  severity: IncidentSeverity
  status: IncidentStatus
  responderId: number
  responderName: string
  assignedById: number
  assignedAt: string
}

export interface AssignmentPageResponse {
  content: IncidentAssignmentResponse[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type MissionUpdateStatus =
  | 'IN_PROGRESS'
  | 'RESOLVED'

export interface UpdateMissionStatusRequest {
  status: MissionUpdateStatus
}

export interface MissionProgressResponse {
  assignmentId: number
  incidentId: number
  status: IncidentStatus
  updatedAt: string
}
