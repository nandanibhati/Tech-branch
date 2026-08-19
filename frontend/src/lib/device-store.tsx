import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { devicesApi } from "@/lib/api"
import type { Device } from "@/types/device"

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
    const updated = await devicesApi.update(id, patch)
    setDevices((prev) => prev.map((d) => (d.id === id ? updated : d)))
    return updated
  }, [])

  const bulkUpdateDevices = useCallback(async (ids: string[], patch: Partial<Device>) => {
    const { devices: updated } = await devicesApi.bulkUpdate(ids, patch)
    const byId = new Map(updated.map((d) => [d.id, d]))
    setDevices((prev) => prev.map((d) => byId.get(d.id) ?? d))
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
