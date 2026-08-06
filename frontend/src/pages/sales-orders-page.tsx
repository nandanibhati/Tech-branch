import { useMemo, useState } from "react"
import { ExternalLink } from "lucide-react"

import { DeviceImage } from "@/components/stock/device-image"
import { StatusChip } from "@/components/stock/device-badges"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import type { Device } from "@/types/device"

const PENDING_STATUSES: Device["status"][] = ["listed"]

export function SalesOrdersPage() {
  const { devices, updateDevice } = useDeviceStore()
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const listed = useMemo(() => devices.filter((d) => PENDING_STATUSES.includes(d.status)), [devices])

  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )

  const handleUpdateDevice = (id: string, patch: Partial<Device>) => {
    updateDevice(id, patch).catch((err) => console.error("Failed to update device:", err))
  }

  const openDevice = (device: Device) => {
    setDrawerDeviceId(device.id)
    setDrawerOpen(true)
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Sales & Orders</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {listed.length} device{listed.length === 1 ? "" : "s"} listed and awaiting a sale.
          </p>
        </div>

        {listed.length === 0 ? (
          <p className="rounded-xl border border-surface-200 bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">
            Nothing listed right now.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {listed.map((device) => (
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
                    {device.ebayListingId && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-brand-700">
                          {device.ebayListingId} <ExternalLink className="size-3" />
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <StatusChip status={device.status} />
              </button>
            ))}
          </div>
        )}
      </div>

      <DeviceDrawer
        device={drawerDevice}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialTab="sales"
        onUpdateDevice={handleUpdateDevice}
      />
    </div>
  )
}
