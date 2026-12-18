import api from './api'
import type { UserRole } from '../types/auth'

export interface AdminAccessAudit {
  id: number
  administratorId: number
  userId: number
  previousRole: UserRole
  newRole: UserRole
  previousEnabled: boolean
  newEnabled: boolean
  createdAt: string
}

export interface AdminAuditPageResponse {
  content: AdminAccessAudit[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export async function getAdminAuditHistory(
  page = 0,
  size = 20,
  userId?: number,
): Promise<AdminAuditPageResponse> {
  const response = await api.get<AdminAuditPageResponse>(
    '/admin/audit/access',
    {
      params: { page, size, userId },
    },
  )

  return response.data
}
