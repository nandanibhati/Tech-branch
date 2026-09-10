"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"

import { authApi } from "@/lib/api"
import {
  clearAuthToken,
  getAuthToken,
  getCachedUser,
  isTokenRemembered,
  setAuthToken,
  setCachedUser,
} from "@/lib/auth-token"
import type { AuthUser } from "@/types/auth"

interface SignupPayload {
  fullName: string
  email: string
  password: string
  phone?: string
  role?: "employee" | "wholesaler"
}

interface AuthStoreValue {
  user: AuthUser | null
  status: "loading" | "ready"
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>
  signup: (payload: SignupPayload) => Promise<{ pending: boolean; message?: string }>
  logout: () => void
}

const AuthStoreContext = createContext<AuthStoreValue | null>(null)

export function AuthStoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<"loading" | "ready">("loading")

  // Validates whatever token is already in storage against the backend once, on mount —
  // this is what lets a reload keep you signed in instead of bouncing to /login every
  // time. If a cached copy of the user is sitting alongside the token, render with that
  // immediately (no blocking "Checking your session…" screen) and let /me verify quietly
  // in the background; only a token that's actually gone bad forces a re-check wait.
  useEffect(() => {
    const token = getAuthToken()
    if (!token) {
      setStatus("ready")
      return
    }
    const cached = getCachedUser<AuthUser>()
    if (cached) {
      setUser(cached)
      setStatus("ready")
    }
    authApi
      .me()
      .then(({ user }) => {
        setUser(user)
        setCachedUser(user, isTokenRemembered())
      })
      .catch(() => {
        clearAuthToken()
        setUser(null)
      })
      .finally(() => setStatus("ready"))
  }, [])

  const login = useCallback(async (email: string, password: string, rememberMe = true) => {
    const { token, user } = await authApi.login({ email, password })
    setAuthToken(token, rememberMe)
    setCachedUser(user, rememberMe)
    setUser(user)
  }, [])

  const signup = useCallback(async (payload: SignupPayload) => {
    const result = await authApi.signup(payload)
    if ("pending" in result) {
      return { pending: true, message: result.message }
    }
    setAuthToken(result.token)
    setCachedUser(result.user)
    setUser(result.user)
    return { pending: false }
  }, [])

  const logout = useCallback(() => {
    clearAuthToken()
    setUser(null)
  }, [])

  return (
    <AuthStoreContext.Provider value={{ user, status, login, signup, logout }}>
      {children}
    </AuthStoreContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthStoreContext)
  if (!ctx) throw new Error("useAuth must be used within an AuthStoreProvider")
  return ctx
}
