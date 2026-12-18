export type UserRole =
  | 'ADMIN'
  | 'COORDINATOR'
  | 'RESPONDER'
  | 'CITIZEN'

export interface AuthUser {
  id: number
  fullName: string
  email: string
  role: UserRole
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  fullName: string
  email: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: AuthUser
}

export type RegisteredUserResponse = AuthUser

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  ADMIN: '/admin',
  COORDINATOR: '/coordinator',
  RESPONDER: '/responder',
  CITIZEN: '/citizen',
}
