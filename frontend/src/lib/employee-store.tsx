import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { employeesApi } from "@/lib/api"
import type { Employee } from "@/types/employee"

interface EmployeeStoreValue {
  employees: Employee[]
  status: "loading" | "ready" | "error"
  error: string | null
  addEmployee: (employee: Employee) => Promise<Employee>
  updateEmployee: (id: string, patch: Partial<Employee>) => Promise<Employee>
  removeEmployee: (id: string) => Promise<void>
}

const EmployeeStoreContext = createContext<EmployeeStoreValue | null>(null)

export function EmployeeStoreProvider({ children }: { children: ReactNode }) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    employeesApi
      .list()
      .then((data) => {
        setEmployees(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load employees")
        setStatus("error")
      })
  }, [])

  const addEmployee = useCallback(async (employee: Employee) => {
    const created = await employeesApi.create(employee)
    setEmployees((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
    return created
  }, [])

  const updateEmployee = useCallback(async (id: string, patch: Partial<Employee>) => {
    const updated = await employeesApi.update(id, patch)
    // Re-sort, not just replace — addEmployee keeps the list alphabetical, so a name edit
    // that isn't re-sorted here would leave that row stuck in its old position until the
    // next add or a reload.
    setEmployees((prev) =>
      prev.map((e) => (e.id === id ? updated : e)).sort((a, b) => a.name.localeCompare(b.name))
    )
    return updated
  }, [])

  const removeEmployee = useCallback(async (id: string) => {
    await employeesApi.remove(id)
    setEmployees((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const value = useMemo(
    () => ({ employees, status, error, addEmployee, updateEmployee, removeEmployee }),
    [employees, status, error, addEmployee, updateEmployee, removeEmployee]
  )

  return <EmployeeStoreContext.Provider value={value}>{children}</EmployeeStoreContext.Provider>
}

export function useEmployeeStore() {
  const ctx = useContext(EmployeeStoreContext)
  if (!ctx) throw new Error("useEmployeeStore must be used within an EmployeeStoreProvider")
  return ctx
}
