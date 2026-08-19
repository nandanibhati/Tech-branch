import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { alertsApi } from "@/lib/api"
import type { CustomAlert } from "@/types/alert"

interface AlertStoreValue {
  alerts: CustomAlert[]
  status: "loading" | "ready" | "error"
  error: string | null
  addAlert: (alert: Partial<CustomAlert>) => Promise<CustomAlert>
  removeAlert: (id: string) => Promise<void>
}

const AlertStoreContext = createContext<AlertStoreValue | null>(null)

export function AlertStoreProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = useState<CustomAlert[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    alertsApi
      .list()
      .then((data) => {
        setAlerts(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load alerts")
        setStatus("error")
      })
  }, [])

  const addAlert = useCallback(async (alert: Partial<CustomAlert>) => {
    const created = await alertsApi.create(alert)
    setAlerts((prev) => [created, ...prev])
    return created
  }, [])

  const removeAlert = useCallback(async (id: string) => {
    await alertsApi.remove(id)
    setAlerts((prev) => prev.filter((a) => a.id !== id))
  }, [])

  const value = useMemo(
    () => ({ alerts, status, error, addAlert, removeAlert }),
    [alerts, status, error, addAlert, removeAlert]
  )

  return <AlertStoreContext.Provider value={value}>{children}</AlertStoreContext.Provider>
}

export function useAlertStore() {
  const ctx = useContext(AlertStoreContext)
  if (!ctx) throw new Error("useAlertStore must be used within an AlertStoreProvider")
  return ctx
}
