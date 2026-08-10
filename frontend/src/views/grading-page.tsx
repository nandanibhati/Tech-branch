"use client"

import { useMemo, useState } from "react"

import { DeviceImage } from "@/components/stock/device-image"
import { GradeBadge, StatusChip } from "@/components/stock/device-badges"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import type { Device } from "@/types/device"

const PENDING_STATUSES: Device["status"][] = ["intake", "testing"]

export function GradingPage() {
  const { devices, updateDevice } = useDeviceStore()
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const pending = useMemo(() => devices.filter((d) => PENDING_STATUSES.includes(d.status)), [devices])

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
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Grading</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {pending.length} device{pending.length === 1 ? "" : "s"} pending inspection and grading.
          </p>
        </div>

        {pending.length === 0 ? (
          <p className="rounded-xl border border-surface-200 bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">
            Nothing pending — every device has been graded.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {pending.map((device) => (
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
                <GradeBadge grade={device.grade} />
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
        initialTab="qc"
        onUpdateDevice={handleUpdateDevice}
      />
    </div>
  )
}