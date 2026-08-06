import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { partsApi } from "@/lib/api"
import type { Part } from "@/types/part"

interface PartsStoreValue {
  parts: Part[]
  addPart: (part: Part) => Promise<Part>
  updatePart: (id: string, patch: Partial<Part>) => Promise<Part>
  removePart: (id: string) => Promise<void>
  usePart: (id: string, payload: { quantity: number; deviceRef?: string; note?: string }) => Promise<Part>
}

const PartsStoreContext = createContext<PartsStoreValue | null>(null)

export function PartsStoreProvider({ children }: { children: ReactNode }) {
  const [parts, setParts] = useState<Part[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    partsApi
      .list()
      .then((data) => {
        setParts(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load parts")
        setStatus("error")
      })
  }, [])

  const addPart = useCallback(async (part: Part) => {
    const created = await partsApi.create(part)
    setParts((prev) => [created, ...prev])
    return created
  }, [])

  const updatePart = useCallback(async (id: string, patch: Partial<Part>) => {
    const updated = await partsApi.update(id, patch)
    setParts((prev) => prev.map((p) => (p.id === id ? updated : p)))
    return updated
  }, [])

  const removePart = useCallback(async (id: string) => {
    await partsApi.remove(id)
    setParts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const usePartFn = useCallback(async (id: string, payload: { quantity: number; deviceRef?: string; note?: string }) => {
    const updated = await partsApi.use(id, payload)
    setParts((prev) => prev.map((p) => (p.id === id ? updated : p)))
    return updated
  }, [])

  const value = useMemo(
    () => ({ parts, addPart, updatePart, removePart, usePart: usePartFn }),
    [parts, addPart, updatePart, removePart, usePartFn]
  )

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
        Loading parts…
      </div>
    )
  }

  if (status === "error") {
    return (
      <div className="flex h-screen items-center justify-center px-6 text-center text-sm text-danger-600">
        Couldn't reach the server: {error}
      </div>
    )
  }

  return <PartsStoreContext.Provider value={value}>{children}</PartsStoreContext.Provider>
}

export function usePartsStore() {
  const ctx = useContext(PartsStoreContext)
  if (!ctx) throw new Error("usePartsStore must be used within a PartsStoreProvider")
  return ctx
}
