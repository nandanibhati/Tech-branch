import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { devicesApi, ordersApi } from "@/lib/api"
import { useAuth } from "@/lib/auth-store"
import { withRetry } from "@/lib/retry"
import { reportSystemAlert } from "@/lib/system-alerts"
import type { Device } from "@/types/device"
import type { Order, OrderStatus } from "@/types/order"

// An order going Cancelled/Returned means the physical device is back in hand — it
// shouldn't stay hidden from the main Stock List as if still sold. Matched by SKU (orders
// don't carry a device id) and pushed via the API directly (order-store has no access to
// device-store's React state, same reason device-store's own maybeLogSaleOrder bypasses
// order-store) — bounces to "ready_to_restock" rather than back to its old pre-sale status,
// since it needs a look-over before it's fit to relist. Runs on add/update/import alike —
// an order can arrive already Cancelled/Returned (manual entry, bulk import), not just
// transition into it via an edit. Best-effort: a failure here shouldn't block the order
// write itself, and only applies to devices still marked sold (a device already moved on
// some other way, e.g. scrapped, shouldn't get silently pulled back into the restock pipeline).
const RESTOCK_ON_ORDER_STATUSES: OrderStatus[] = ["Cancelled", "Returned"]

async function maybeRestockDevice(order: Order, knownDevices?: Device[]) {
  if (!RESTOCK_ON_ORDER_STATUSES.includes(order.status) || !order.sku) return
  try {
    // Case/whitespace-insensitive — the order's SKU is free-typed (manual entry, Excel
    // import) rather than picked from the device record itself, so a stray space or
    // differing case shouldn't be enough to silently miss the match and leave the device
    // stuck marked sold. Guard against a whitespace-only SKU normalizing to "" and
    // matching on an empty string instead of finding nothing.
    const target = order.sku.trim().toLowerCase()
    if (!target) return
    // The whole lookup-and-update is retried as one unit, not just the final write — a
    // transient failure fetching `devices` (when knownDevices isn't passed) shouldn't
    // surface as "couldn't restock" when a second attempt moments later would've worked fine.
    await withRetry(async () => {
      const devices = knownDevices ?? (await devicesApi.list())
      const device = devices.find((d) => d.sku.trim().toLowerCase() === target)
      if (device && device.status === "sold") {
        // Same reset device-store.tsx's normalizeStatusPatch does for a device returned by
        // hand — this path (an order going Cancelled/Returned) sets status directly via the
        // API rather than through updateDevice, so it needs its own copy of the same fix.
        // Literal empty values, not undefined — JSON.stringify would otherwise drop them and
        // the old sale details would silently survive the "clear".
        await devicesApi.update(device.id, {
          status: "ready_to_restock",
          dateSold: "",
          salePrice: 0,
          soldTo: "",
          customerName: "",
          trackingNumber: "",
        })
      }
    })
  } catch (err) {
    console.error("Failed to restock device for cancelled/returned order:", err)
    reportSystemAlert(
      `Order ${order.orderId} went ${order.status}, but its device (SKU ${order.sku}) couldn't be moved back ` +
        `to Ready to Restock. Open it in Stock and fix its status by hand.`
    )
  }
}

// Per the client: once a parts_only device's parts have actually been sold (an order
// exists for its SKU that isn't itself Cancelled/Returned), it should disappear from Parts
// Inventory's "Devices Being Parted Out" list entirely, not sit there indefinitely after
// the sale. "Scrap" is the terminal status for this — there's no shell/carcass left worth
// tracking once its parts are gone. Runs alongside maybeRestockDevice on the same
// add/update/import paths; the two never fire on the same device (one only touches "sold",
// this one only touches "parts_only").
async function maybeScrapPartedOutDevice(order: Order, knownDevices?: Device[]) {
  if (RESTOCK_ON_ORDER_STATUSES.includes(order.status) || !order.sku) return
  try {
    const target = order.sku.trim().toLowerCase()
    if (!target) return
    await withRetry(async () => {
      const devices = knownDevices ?? (await devicesApi.list())
      const device = devices.find((d) => d.sku.trim().toLowerCase() === target)
      if (device && device.status === "parts_only") {
        await devicesApi.update(device.id, { status: "scrap" })
      }
    })
  } catch (err) {
    console.error("Failed to scrap parted-out device for its sale order:", err)
    reportSystemAlert(
      `Order ${order.orderId} sold off the parts for SKU ${order.sku}, but the device couldn't be moved to ` +
        `Scrap. Open it in Parts Inventory and fix its status by hand.`
    )
  }
}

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
    void maybeRestockDevice(created)
    void maybeScrapPartedOutDevice(created)
    return created
  }, [])

  const updateOrder = useCallback(async (id: string, patch: Partial<Order>) => {
    const updated = await ordersApi.update(id, patch)
    setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)))
    void maybeRestockDevice(updated)
    void maybeScrapPartedOutDevice(updated)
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
    const toRestock = fresh.filter((o) => RESTOCK_ON_ORDER_STATUSES.includes(o.status) && o.sku)
    const toScrap = fresh.filter((o) => !RESTOCK_ON_ORDER_STATUSES.includes(o.status) && o.sku)
    if (toRestock.length || toScrap.length) {
      const devices = await devicesApi.list()
      for (const order of toRestock) void maybeRestockDevice(order, devices)
      for (const order of toScrap) void maybeScrapPartedOutDevice(order, devices)
    }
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
