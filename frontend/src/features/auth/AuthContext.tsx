import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import type { ReactNode } from 'react'

import api, {
  getAccessToken,
  setAccessToken,
  removeAccessToken,
} from '../../services/api'

import type {
  AuthUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisteredUserResponse,
} from '../../types/auth'

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (request: LoginRequest) => Promise<AuthUser>
  register: (
    request: RegisterRequest,
  ) => Promise<RegisteredUserResponse>
  logout: () => void
}

const AuthContext =
  createContext<AuthContextValue | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)

  const [isLoading, setIsLoading] = useState(
    () => Boolean(getAccessToken()),
  )

  useEffect(() => {
    const token = getAccessToken()

    if (!token) {
      return
    }

    const controller = new AbortController()

    async function restoreSession() {
      try {
        const response = await api.get<AuthUser>(
          '/users/me',
          {
            signal: controller.signal,
          },
        )

        if (
          !controller.signal.aborted &&
          getAccessToken() === token
        ) {
          setUser(response.data)
        }
      } catch {
        if (
          !controller.signal.aborted &&
          getAccessToken() === token
        ) {
          removeAccessToken()
          setUser(null)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void restoreSession()

    return () => controller.abort()
  }, [])

  async function login(
    request: LoginRequest,
  ): Promise<AuthUser> {
    const response = await api.post<LoginResponse>(
      '/auth/login',
      request,
    )

    const {
      accessToken,
      user: authenticatedUser,
    } = response.data

    setAccessToken(accessToken)
    setUser(authenticatedUser)
    setIsLoading(false)

    return authenticatedUser
  }

  async function register(
    request: RegisterRequest,
  ): Promise<RegisteredUserResponse> {
    const response =
      await api.post<RegisteredUserResponse>(
        '/auth/register',
        request,
      )

    return response.data
  }

  function logout(): void {
    removeAccessToken()
    setUser(null)
    setIsLoading(false)
  }

  const value: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
    isLoading,
    login,
    register,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider',
    )
  }

  return context
}
