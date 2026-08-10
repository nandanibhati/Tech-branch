"use client"

import { useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import { DeviceImage } from "@/components/stock/device-image"
import { StatusChip } from "@/components/stock/device-badges"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import type { Device } from "@/types/device"

export function ImeiLookupPage() {
  const { devices, updateDevice } = useDeviceStore()
  const [query, setQuery] = useState("")
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )

  const handleUpdateDevice = async (id: string, patch: Partial<Device>) => {
    try {
      await updateDevice(id, patch)
      return true
    } catch (err) {
      console.error("Failed to update device:", err)
      return false
    }
  }

  const openDevice = (device: Device) => {
    setDrawerDeviceId(device.id)
    setDrawerOpen(true)
  }

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return devices.filter((d) => d.imei.toLowerCase().includes(q)).slice(0, 25)
  }, [query, devices])

  // Exact full-IMEI match — jump straight to the device's history, then clear the field.
  // Clearing (rather than leaving the matched IMEI sitting in the box) means re-scanning the
  // same barcode twice in a row still triggers this effect the second time too — otherwise
  // `query` would be unchanged between scans and the drawer wouldn't reopen.
  useEffect(() => {
    const q = query.trim()
    if (!q) return
    const exact = devices.find((d) => d.imei === q)
    if (exact) {
      openDevice(exact)
      setQuery("")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-10">
        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">IMEI Lookup</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter a full or partial IMEI to pull up a device's complete history.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-surface-400" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Scan or type an IMEI…"
            className="h-14 rounded-xl pl-12 text-base"
          />
        </div>

        {query.trim() === "" && (
          <p className="text-center text-sm text-muted-foreground">
            Devices in stock: {devices.length}
          </p>
        )}

        {query.trim() !== "" && matches.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">No devices match that IMEI.</p>
        )}

        <div className="flex flex-col gap-2">
          {matches.map((device) => (
            <button
              key={device.id}
              type="button"
              onClick={() => openDevice(device)}
              className="flex items-center gap-3 rounded-xl border border-surface-200 bg-card p-3 text-left shadow-soft transition-colors hover:bg-surface-50"
            >
              <DeviceImage manufacturer={device.manufacturer} className="size-12 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-surface-900">{device.model}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-surface-500">
                  <span className="font-mono">{device.imei}</span>
                  <span>·</span>
                  <span>{device.sku}</span>
                </div>
              </div>
              <StatusChip status={device.status} />
            </button>
          ))}
        </div>
      </div>

      <DeviceDrawer
        device={drawerDevice}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialTab="device"
        onUpdateDevice={handleUpdateDevice}
      />
    </div>
  )
}