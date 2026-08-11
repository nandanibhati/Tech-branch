"use client"

import { useAuth } from "@/lib/auth-store"
import { DashboardPage } from "@/views/dashboard-page"
import { EmployeeDashboardPage } from "@/views/employee-dashboard-page"

export function HomeRoute() {
  const { user } = useAuth()
  return user?.role === "admin" ? <DashboardPage /> : <EmployeeDashboardPage />
}
