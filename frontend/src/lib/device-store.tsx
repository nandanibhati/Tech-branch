import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import { devicesApi, ordersApi } from "@/lib/api"
import { withRetry } from "@/lib/retry"
import { reportSystemAlert } from "@/lib/system-alerts"
import type { Device, DeviceStatus } from "@/types/device"

// Fires from the *one* place every device update goes through (updateDevice/
// bulkUpdateDevices), regardless of which screen triggered it — the quick status dropdown
// on the stock table, bulk edit, the device drawer's Sale tab, parts-page's auto-sold-on-
// parts-used flow, anything. Previously this only lived inside the device drawer's own
// Save handler, so a device marked Sold via the quick dropdown (a very common path) never
// got logged unless someone happened to reopen it in the full drawer afterward — this is
// what kept leaving Sales & Orders short of the real sold count. Best-effort: never throws
// into the caller, a failure here shouldn't block the device update itself.
// "Returned" was being used as a terminal status devices just sat in — invisible on the
// main Stock List (it's in OUT_OF_STOCK_STATUSES, same as Sold/Parts Only) with no forced
// next step, so a returned device silently vanished from the pipeline until someone
// remembered to flip it again by hand. Per the client: a returned item should go straight
// back into visible stock. Rewriting the patch itself (rather than a second follow-up
// update) keeps this a single API call and applies to every entry point that can set
// status, same as maybeLogSaleOrder below.
// Per the client: a device becoming Ready to List or Listed should show up on the
// wholesaler-facing view automatically — staff shouldn't need a second, separate step to
// "publish" it there. Symmetrically, a device leaving that pair (sold, back into repair,
// failed QC, ...) needs the flag cleared again — otherwise it stays "visible" in the
// database even though the wholesale read itself now also filters on current status
// (WholesaleController), which just meant this flag silently went stale/inaccurate instead
// of actually leaking anything. Either direction only touches it when the caller didn't
// already set wholesaleVisible explicitly in the same patch — a manual override still wins.
const AUTO_WHOLESALE_STATUSES: DeviceStatus[] = ["ready_to_list", "listed"]

function normalizeStatusPatch<T extends Partial<Device>>(patch: T): T {
  let next: T = patch.status === "returned" ? { ...patch, status: "ready_to_restock" } : patch
  if (patch.status === "returned") {
    // Per the client: a returned device's old sale details are stale the moment it's back
    // in hand — leaving them in place made a device that's now sitting in Ready to Restock
    // still show its previous buyer/sale price/tracking number, as if that sale were still
    // current. returnDetails itself is left alone (that's the record of *this* return, not
    // the sale it's undoing). Literal empty values, not `undefined` — see device-drawer.tsx's
    // handleSave (and its commit history) for why: JSON.stringify drops undefined keys
    // entirely, so the field would be *absent* from the request rather than cleared, and the
    // backend's partial-merge PATCH would leave the old sale details in place untouched.
    next = {
      ...next,
      dateSold: "",
      salePrice: 0,
      soldTo: "",
      customerName: "",
      trackingNumber: "",
    }
  }
  if (next.status && next.wholesaleVisible === undefined) {
    next = { ...next, wholesaleVisible: AUTO_WHOLESALE_STATUSES.includes(next.status) }
  }
  return next
}

async function maybeLogSaleOrder(updated: Device) {
  if (updated.status !== "sold") return
  const sellingPrice = updated.salePrice ?? 0
  const costPrice = updated.purchasePrice ?? 0
  try {
    // Deliberately doesn't skip just because prevDevice was already "sold" — a device
    // imported (or bulk-marked) as Sold directly never goes through a Sold *transition*,
    // so gating on that left it permanently un-logged even once someone filled in its real
    // sale price/date afterward. The exists() check below is what actually prevents
    // duplicates, so it's safe to check on every save of a Sold device, not just the first
    // one that flips it there. Also covers the ordinary case: correcting a status that
    // drifted away from Sold back to Sold, or re-saving after some other edit — that
    // shouldn't re-trigger a fresh order either, and exists() already handles it.
    // Case/whitespace-insensitive for the same reason order-store's restock-on-cancel match
    // is: an order's orderId/sku can be free-typed (manual entry, Excel/eBay import) rather
    // than copied verbatim from the device record, so an exact-match comparison here could
    // miss the already-logged order on a stray space or case difference and duplicate it.
    // Cancelled/Returned orders don't count as "already logged" — a device selling again
    // (e.g. its parts sold off after an earlier sale on the same SKU fell through) needs its
    // own fresh order, not to be silently skipped because a dead order for that SKU exists.
    // ordersApi.list() (reading the full ledger) is admin-only since it carries revenue/profit
    // figures — an EMPLOYEE session would 403 there. exists() is a boolean-only endpoint any
    // authenticated staff member can call precisely so this dedupe check works regardless of
    // who's marking the device Sold, without needing ledger read access.
    // Retried as one unit (not just the create call) — a transient failure (dropped
    // connection, a momentary 401 while a session token refreshes) on the exists() check
    // itself previously surfaced as "couldn't log the order" even when one had already been
    // logged just fine; retrying from exists() again is also what keeps this duplicate-safe.
    await withRetry(async () => {
      const { exists } = await ordersApi.exists(updated.sku)
      if (exists) return
      await ordersApi.create({
        id: crypto.randomUUID(),
        site: updated.soldTo || "Manual Sale",
        orderId: updated.sku,
        sku: updated.sku,
        product: `${updated.manufacturer} ${updated.model}`,
        date: updated.dateSold || new Date().toISOString().slice(0, 10),
        employeeName: updated.enteredBy || undefined,
        status: "Delivered",
        quantity: 1,
        sellingPrice,
        costPrice,
        ebayFee: 0,
        adFee: 0,
        deliveryCost: 0,
        revenue: sellingPrice,
        profit: sellingPrice - costPrice,
        margin: sellingPrice > 0 ? Number((((sellingPrice - costPrice) / sellingPrice) * 100).toFixed(2)) : 0,
        trackingNo: updated.trackingNumber || undefined,
        courierScanned: "No",
        notes: updated.customerName ? `Customer: ${updated.customerName}` : undefined,
      })
    })
  } catch (err) {
    console.error("Failed to auto-log order for sold device:", err)
    // This used to be console-only — a device could sell and quietly never show up in
    // Sales & Orders with nothing telling anyone it happened. A visible, stays-up-until-
    // dismissed banner (not the usual auto-dismissing Toast) means someone actually sees
    // it and can re-save the device to retry, instead of it only surfacing days later when
    // a report doesn't add up.
    reportSystemAlert(
      `Couldn't log the sale order for ${updated.sku} (${updated.manufacturer} ${updated.model}). ` +
        `Reopen it and save the Sales tab again to retry.`
    )
  }
}

interface DeviceStoreValue {
  devices: Device[]
  status: "loading" | "ready" | "error"
  error: string | null
  addDevice: (device: Device) => Promise<Device>
  updateDevice: (id: string, patch: Partial<Device>) => Promise<Device>
  bulkUpdateDevices: (ids: string[], patch: Partial<Device>) => Promise<number>
  removeDevices: (ids: string[]) => Promise<{ removed: number; failed: number }>
  importDevices: (devices: Device[]) => Promise<{ saved: Device[]; failed: number }>
}

const DeviceStoreContext = createContext<DeviceStoreValue | null>(null)

export function DeviceStoreProvider({ children }: { children: ReactNode }) {
  const [devices, setDevices] = useState<Device[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)
  // updateDevice/bulkUpdateDevices are memoized with an empty dep array, so they can't
  // close over `devices` directly without going stale — this ref stays current instead.
  const devicesRef = useRef<Device[]>([])
  useEffect(() => {
    devicesRef.current = devices
  }, [devices])

  useEffect(() => {
    devicesApi
      .list()
      .then((data) => {
        setDevices(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load devices")
        setStatus("error")
      })
  }, [])

  const addDevice = useCallback(async (device: Device) => {
    const created = await devicesApi.create(device)
    setDevices((prev) => [created, ...prev])
    return created
  }, [])

  const updateDevice = useCallback(async (id: string, patch: Partial<Device>) => {
    const updated = await devicesApi.update(id, normalizeStatusPatch(patch))
    setDevices((prev) => prev.map((d) => (d.id === id ? updated : d)))
    void maybeLogSaleOrder(updated)
    return updated
  }, [])

  const bulkUpdateDevices = useCallback(async (ids: string[], patch: Partial<Device>) => {
    const { devices: updated } = await devicesApi.bulkUpdate(ids, normalizeStatusPatch(patch))
    const byId = new Map(updated.map((d) => [d.id, d]))
    setDevices((prev) => prev.map((d) => byId.get(d.id) ?? d))
    for (const d of updated) void maybeLogSaleOrder(d)
    return updated.length
  }, [])

  // Uses allSettled (not all) so one failed delete in a batch doesn't stop the rest from being
  // reflected locally — previously a single failure (already-deleted row, transient network
  // error) meant setDevices never ran at all, leaving successfully-deleted devices still shown.
  const removeDevices = useCallback(async (ids: string[]) => {
    const results = await Promise.allSettled(ids.map((id) => devicesApi.remove(id)))
    const removed = new Set(ids.filter((_, i) => results[i].status === "fulfilled"))
    setDevices((prev) => prev.filter((d) => !removed.has(d.id)))
    return { removed: removed.size, failed: ids.length - removed.size }
  }, [])

  // Upserts by id — used for spreadsheet imports, which may re-import rows that already exist.
  // Uses allSettled (not all) so one bad row can't take the rest of a large import down with
  // it: rows that fail both update and create are dropped from the count, but every row that
  // did save still lands in local state instead of silently vanishing until a manual refresh.
  const importDevices = useCallback(async (incoming: Device[]) => {
    const results = await Promise.allSettled(
      incoming.map((device) => devicesApi.update(device.id, device).catch(() => devicesApi.create(device)))
    )
    const saved = results.filter((r) => r.status === "fulfilled").map((r) => r.value)
    const failed = results.length - saved.length

    setDevices((prev) => {
      const byId = new Map(prev.map((d) => [d.id, d]))
      for (const d of saved) byId.set(d.id, d)
      return [...byId.values()]
    })
    return { saved, failed }
  }, [])

  const value = useMemo(
    () => ({ devices, status, error, addDevice, updateDevice, bulkUpdateDevices, removeDevices, importDevices }),
    [devices, status, error, addDevice, updateDevice, bulkUpdateDevices, removeDevices, importDevices]
  )

  return <DeviceStoreContext.Provider value={value}>{children}</DeviceStoreContext.Provider>
}

export function useDeviceStore() {
  const ctx = useContext(DeviceStoreContext)
  if (!ctx) throw new Error("useDeviceStore must be used within a DeviceStoreProvider")
  return ctx
}
