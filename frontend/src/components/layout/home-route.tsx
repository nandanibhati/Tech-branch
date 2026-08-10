"use client"

import { useRole } from "@/lib/role-store"
import { DashboardPage } from "@/views/dashboard-page"
import { EmployeeDashboardPage } from "@/views/employee-dashboard-page"

export function HomeRoute() {
  const { role } = useRole()
  return role === "admin" ? <DashboardPage /> : <EmployeeDashboardPage />
}
