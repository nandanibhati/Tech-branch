import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { purchaseOrdersApi } from "@/lib/api"
import type { PurchaseOrder } from "@/types/purchase-order"

interface PurchaseOrderStoreValue {
  purchaseOrders: PurchaseOrder[]
  addPurchaseOrder: (po: PurchaseOrder) => Promise<PurchaseOrder>
  updatePurchaseOrder: (id: string, patch: Partial<PurchaseOrder>) => Promise<PurchaseOrder>
  removePurchaseOrder: (id: string) => Promise<void>
}

const PurchaseOrderStoreContext = createContext<PurchaseOrderStoreValue | null>(null)

export function PurchaseOrderStoreProvider({ children }: { children: ReactNode }) {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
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
  }, [])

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
    () => ({ purchaseOrders, addPurchaseOrder, updatePurchaseOrder, removePurchaseOrder }),
    [purchaseOrders, addPurchaseOrder, updatePurchaseOrder, removePurchaseOrder]
  )

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
        Loading purchase orders…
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

  return <PurchaseOrderStoreContext.Provider value={value}>{children}</PurchaseOrderStoreContext.Provider>
}

export function usePurchaseOrderStore() {
  const ctx = useContext(PurchaseOrderStoreContext)
  if (!ctx) throw new Error("usePurchaseOrderStore must be used within a PurchaseOrderStoreProvider")
  return ctx
}
