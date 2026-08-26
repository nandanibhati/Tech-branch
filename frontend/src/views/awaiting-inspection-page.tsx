"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import { DeviceImage } from "@/components/stock/device-image"
import { GradeBadge } from "@/components/stock/device-badges"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { formatGBP } from "@/lib/format"
import { useDeviceStore } from "@/lib/device-store"
import { useLiveSearch } from "@/lib/nav-state"
import type { Device } from "@/types/device"

export function AwaitingInspectionPage() {
  const { devices, updateDevice } = useDeviceStore()
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [search, setSearch] = useLiveSearch()

  const awaitingInspection = useMemo(() => {
    const pending = devices.filter((d) => d.status === "testing")
    const q = search.trim().toLowerCase()
    if (!q) return pending
    return pending.filter((d) =>
      [d.manufacturer, d.model, d.imei, d.sku].filter(Boolean).join(" ").toLowerCase().includes(q)
    )
  }, [devices, search])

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

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Awaiting Inspection</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {awaitingInspection.length} device{awaitingInspection.length === 1 ? "" : "s"} newly received, waiting to be inspected.
          </p>
        </div>

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-surface-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by model, IMEI, or SKU…"
            className="h-9 pl-9"
          />
        </div>

        {awaitingInspection.length === 0 ? (
          <p className="rounded-xl border border-surface-200 bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">
            {search.trim() ? "No devices match your search." : "Nothing waiting — no devices are awaiting inspection."}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {awaitingInspection.map((device) => (
              <button
                key={device.id}
                type="button"
                onClick={() => openDevice(device)}
                className="flex items-center gap-3 rounded-xl border border-surface-200 bg-card p-3 text-left shadow-soft transition-colors hover:bg-surface-50"
              >
                <DeviceImage manufacturer={device.manufacturer} className="size-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-surface-900">
                    {device.manufacturer} {device.model}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-surface-500">
                    <span className="font-mono">{device.imei}</span>
                    <span>·</span>
                    <span>{device.sku}</span>
                  </div>
                </div>
                <GradeBadge grade={device.grade} />
                <span className="w-20 shrink-0 text-right text-sm font-medium text-surface-800">
                  {formatGBP(device.purchasePrice)}
                </span>
              </button>
            ))}
          </div>
        )}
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
