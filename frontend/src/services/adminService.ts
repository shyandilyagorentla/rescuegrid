import api from './api'

import type {
  AuthUser,
  UserRole,
} from '../types/auth'

export interface AdminUserPageResponse {
  content: AuthUser[]
  number: number
  size: number
  totalElements: number
  totalPages: number
}

export interface AdminManagedUser extends AuthUser {
  enabled: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminUserDirectoryResponse {
  content: AdminManagedUser[]
  number: number
  size: number
  totalElements: number
  totalPages: number
}

export interface UpdateUserAccessRequest {
  role: UserRole
  enabled: boolean
}

export async function getAdminUsers(
  page = 0,
  size = 20,
): Promise<AdminUserPageResponse> {
  const response = await api.get<AdminUserPageResponse>(
    '/admin/users',
    { params: { page, size } },
  )

  return response.data
}

export async function getAllAdminUsers(): Promise<AuthUser[]> {
  const firstPage = await getAdminUsers(0, 100)
  const users = [...firstPage.content]

  for (let page = 1; page < firstPage.totalPages; page++) {
    const result = await getAdminUsers(page, 100)
    users.push(...result.content)
  }

  return [
    ...new Map(
      users.map((user) => [user.id, user]),
    ).values(),
  ]
}

export async function getUserDirectory(
  page = 0,
  size = 100,
): Promise<AdminUserDirectoryResponse> {
  const response = await api.get<AdminUserDirectoryResponse>(
    '/admin/users/directory',
    { params: { page, size } },
  )

  return response.data
}

export async function getAllManagedUsers(): Promise<
  AdminManagedUser[]
> {
  const firstPage = await getUserDirectory()
  const users = [...firstPage.content]

  for (let page = 1; page < firstPage.totalPages; page++) {
    const result = await getUserDirectory(page, 100)
    users.push(...result.content)
  }

  return [
    ...new Map(
      users.map((user) => [user.id, user]),
    ).values(),
  ]
}

export async function updateUserAccess(
  userId: number,
  request: UpdateUserAccessRequest,
): Promise<AdminManagedUser> {
  const response = await api.patch<AdminManagedUser>(
    `/admin/users/${userId}/access`,
    request,
  )

  return response.data
}
