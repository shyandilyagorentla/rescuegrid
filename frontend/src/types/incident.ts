export type IncidentSeverity =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'CRITICAL'

export type IncidentStatus =
  | 'REPORTED'
  | 'VERIFIED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED'

export interface IncidentResponse {
  id: number
  title: string
  description: string
  locationText: string
  latitude: number | null
  longitude: number | null
  severity: IncidentSeverity
  status: IncidentStatus
  reportedById: number
  createdAt: string
  updatedAt: string
}

export interface CreateIncidentRequest {
  title: string
  description: string
  locationText: string
  latitude?: number | null
  longitude?: number | null
  severity: IncidentSeverity
}

export interface IncidentStatusHistoryResponse {
  id: number
  incidentId: number
  changedById: number
  previousStatus: IncidentStatus | null
  newStatus: IncidentStatus
  changedAt: string
}

export interface IncidentPageResponse {
  content: IncidentResponse[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export const INCIDENT_STATUS_LABELS: Record<
  IncidentStatus,
  string
> = {
  REPORTED: 'Reported',
  VERIFIED: 'Verified',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
}

export const INCIDENT_SEVERITY_LABELS: Record<
  IncidentSeverity,
  string
> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

export const ACTIVE_INCIDENT_STATUSES: IncidentStatus[] = [
  'REPORTED',
  'VERIFIED',
  'ASSIGNED',
  'IN_PROGRESS',
]
