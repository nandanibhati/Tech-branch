import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { purchaseOrdersApi } from "@/lib/api"
import { useAuth } from "@/lib/auth-store"
import type { PurchaseOrder } from "@/types/purchase-order"

interface PurchaseOrderStoreValue {
  purchaseOrders: PurchaseOrder[]
  status: "loading" | "ready" | "error"
  error: string | null
  addPurchaseOrder: (po: PurchaseOrder) => Promise<PurchaseOrder>
  updatePurchaseOrder: (id: string, patch: Partial<PurchaseOrder>) => Promise<PurchaseOrder>
  removePurchaseOrder: (id: string) => Promise<void>
}

const PurchaseOrderStoreContext = createContext<PurchaseOrderStoreValue | null>(null)

export function PurchaseOrderStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const isAdmin = user?.role === "admin"
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  // Purchase orders are an admin-only resource (Purchase is admin-gated in the nav, and
  // the API enforces the same) — non-admin accounts skip the fetch entirely rather
  // than tripping DataLoadingGate's error screen on an expected 403.
  useEffect(() => {
    if (!isAdmin) {
      setStatus("ready")
      return
    }
    purchaseOrdersApi
      .list()
      .then((data) => {
        setPurchaseOrders(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load purchase orders")
        setStatus("error")
      })
  }, [isAdmin])

  const addPurchaseOrder = useCallback(async (po: PurchaseOrder) => {
    const created = await purchaseOrdersApi.create(po)
    setPurchaseOrders((prev) => [created, ...prev])
    return created
  }, [])

  const updatePurchaseOrder = useCallback(async (id: string, patch: Partial<PurchaseOrder>) => {
    const updated = await purchaseOrdersApi.update(id, patch)
    setPurchaseOrders((prev) => prev.map((po) => (po.id === id ? updated : po)))
    return updated
  }, [])

  const removePurchaseOrder = useCallback(async (id: string) => {
    await purchaseOrdersApi.remove(id)
    setPurchaseOrders((prev) => prev.filter((po) => po.id !== id))
  }, [])

  const value = useMemo(
    () => ({ purchaseOrders, status, error, addPurchaseOrder, updatePurchaseOrder, removePurchaseOrder }),
    [purchaseOrders, status, error, addPurchaseOrder, updatePurchaseOrder, removePurchaseOrder]
  )

  return <PurchaseOrderStoreContext.Provider value={value}>{children}</PurchaseOrderStoreContext.Provider>
}

export function usePurchaseOrderStore() {
  const ctx = useContext(PurchaseOrderStoreContext)
  if (!ctx) throw new Error("usePurchaseOrderStore must be used within a PurchaseOrderStoreProvider")
  return ctx
}
