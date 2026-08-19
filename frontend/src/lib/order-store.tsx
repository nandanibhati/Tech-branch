import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { ordersApi } from "@/lib/api"
import { useAuth } from "@/lib/auth-store"
import type { Order } from "@/types/order"

interface OrderStoreValue {
  orders: Order[]
  status: "loading" | "ready" | "error"
  error: string | null
  addOrder: (order: Order) => Promise<Order>
  updateOrder: (id: string, patch: Partial<Order>) => Promise<Order>
  removeOrder: (id: string) => Promise<void>
  importOrders: (rows: Record<string, unknown>[]) => Promise<number>
}

const OrderStoreContext = createContext<OrderStoreValue | null>(null)

export function OrderStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const isAdmin = user?.role === "admin"
  const [orders, setOrders] = useState<Order[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  // Orders are an admin-only resource (Sales & Orders is admin-gated in the nav, and
  // the API enforces the same) — non-admin accounts skip the fetch entirely rather
  // than tripping DataLoadingGate's error screen on an expected 403.
  useEffect(() => {
    if (!isAdmin) {
      setStatus("ready")
      return
    }
    ordersApi
      .list()
      .then((data) => {
        setOrders(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load orders")
        setStatus("error")
      })
  }, [isAdmin])

  const addOrder = useCallback(async (order: Order) => {
    const created = await ordersApi.create(order)
    setOrders((prev) => [created, ...prev])
    return created
  }, [])

  const updateOrder = useCallback(async (id: string, patch: Partial<Order>) => {
    const updated = await ordersApi.update(id, patch)
    setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)))
    return updated
  }, [])

  const removeOrder = useCallback(async (id: string) => {
    await ordersApi.remove(id)
    setOrders((prev) => prev.filter((o) => o.id !== id))
  }, [])

  const importOrders = useCallback(async (rows: Record<string, unknown>[]) => {
    const result = await ordersApi.bulkImport(rows)
    const fresh = await ordersApi.list()
    setOrders(fresh)
    return result.count
  }, [])

  const value = useMemo(
    () => ({ orders, status, error, addOrder, updateOrder, removeOrder, importOrders }),
    [orders, status, error, addOrder, updateOrder, removeOrder, importOrders]
  )

  return <OrderStoreContext.Provider value={value}>{children}</OrderStoreContext.Provider>
}

export function useOrderStore() {
  const ctx = useContext(OrderStoreContext)
  if (!ctx) throw new Error("useOrderStore must be used within an OrderStoreProvider")
  return ctx
}
