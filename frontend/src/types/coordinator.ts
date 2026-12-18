import type {
  IncidentStatus,
} from './incident'

export type IncidentReviewDecision =
  | 'VERIFY'
  | 'REJECT'

export interface ReviewIncidentRequest {
  decision: IncidentReviewDecision
}

export interface IncidentReviewAuditResponse {
  id: number
  incidentId: number
  reviewerId: number
  decision: IncidentReviewDecision
  previousStatus: IncidentStatus
  newStatus: IncidentStatus
  reviewedAt: string
}

export interface CoordinatorIncidentFilters {
  status?: IncidentStatus
  page?: number
  size?: number
}
