"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { useAuth } from "@/lib/auth-store"

// Nav-level hiding (app-shell.tsx) keeps Employees from seeing these links, but the
// route itself must also refuse direct navigation (typing the URL, a stale bookmark).
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const router = useRouter()
  const isAdmin = user?.role === "admin"

  useEffect(() => {
    if (!isAdmin) router.replace("/")
  }, [isAdmin, router])

  if (!isAdmin) return null
  return children
}
