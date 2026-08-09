import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"

import { useRole } from "@/lib/role-store"

// Nav-level hiding (app-shell.tsx) keeps Employees from seeing these links, but the
// route itself must also refuse direct navigation (typing the URL, a stale bookmark).
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { role } = useRole()
  if (role !== "admin") return <Navigate to="/" replace />
  return children
}
