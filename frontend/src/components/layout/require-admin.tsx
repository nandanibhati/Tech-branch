"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { useRole } from "@/lib/role-store"

// Nav-level hiding (app-shell.tsx) keeps Employees from seeing these links, but the
// route itself must also refuse direct navigation (typing the URL, a stale bookmark).
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { role } = useRole()
  const router = useRouter()

  useEffect(() => {
    if (role !== "admin") router.replace("/")
  }, [role, router])

  if (role !== "admin") return null
  return children
}
