"use client"

import { useMemo, useState } from "react"
import { CheckCircle2, Search, ShieldAlert } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Toast, type ToastState } from "@/components/ui/toast"
import { DeviceImage } from "@/components/stock/device-image"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { daysUntilDeadline, dwfState } from "@/lib/dwf"
import { useDeviceStore } from "@/lib/device-store"
import { formatDate } from "@/lib/format"
import { useLiveSearch } from "@/lib/nav-state"
import type { Device } from "@/types/device"

function DeadlineNote({ deadline }: { deadline: string }) {
  const days = daysUntilDeadline(deadline)
  if (!Number.isFinite(days)) return null
  if (days < 0) return <span className="text-danger-600">Overdue by {Math.abs(days)} day{Math.abs(days) === 1 ? "" : "s"}</span>
  if (days === 0) return <span className="text-warning-600">Due today</span>
  return <span className="text-muted-foreground">Due in {days} day{days === 1 ? "" : "s"}</span>
}

export function DataWipePage() {
  const { devices, updateDevice } = useDeviceStore()
  const [toast, setToast] = useState<ToastState | null>(null)
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [search, setSearch] = useLiveSearch()
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const pending = useMemo(() => {
    const q = search.trim().toLowerCase()
    return devices
      .filter((d) => dwfState(d) === "overdue" || dwfState(d) === "pending")
      .filter(
        (d) =>
          !q || [d.manufacturer, d.model, d.imei, d.sku].filter(Boolean).join(" ").toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aDeadline = a.dataWipeDeadline ?? "9999-99-99"
        const bDeadline = b.dataWipeDeadline ?? "9999-99-99"
        return aDeadline.localeCompare(bDeadline)
      })
  }, [devices, search])

  const overdueCount = pending.filter((d) => dwfState(d) === "overdue").length

  const [showAllDone, setShowAllDone] = useState(false)

  const allDone = useMemo(
    () =>
      devices
        .filter((d) => dwfState(d) === "done")
        .sort((a, b) => (b.dataWipeDate ?? b.updatedAt ?? "").localeCompare(a.dataWipeDate ?? a.updatedAt ?? "")),
    [devices]
  )
  const recentlyDone = showAllDone ? allDone : allDone.slice(0, 10)

  const drawerDevice = useMemo(() => devices.find((d) => d.id === drawerDeviceId) ?? null, [devices, drawerDeviceId])

  const openDevice = (device: Device) => {
    setDrawerDeviceId(device.id)
    setDrawerOpen(true)
  }

  const handleDeadlineChange = (device: Device, deadline: string) => {
    updateDevice(device.id, { dataWipeDeadline: deadline }).catch((err) =>
      notify(err instanceof Error ? err.message : "Failed to update deadline.", "info")
    )
  }

  const handleMarkDone = (device: Device) => {
    updateDevice(device.id, { dataWipeStatus: "DWP", dataWipeDate: new Date().toISOString().slice(0, 10) })
      .then(() => notify(`${device.model} marked as wiped.`))
      .catch((err) => notify(err instanceof Error ? err.message : "Failed to update device.", "info"))
  }

  const handleUpdateDevice = async (id: string, patch: Partial<Device>) => {
    try {
      await updateDevice(id, patch)
      return true
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update device.", "info")
      return false
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-5 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Data Wipe</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {pending.length} device{pending.length === 1 ? "" : "s"} awaiting data wipe.
            {overdueCount > 0 && <span className="text-danger-600"> {overdueCount} overdue.</span>}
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

        {pending.length === 0 ? (
          <p className="rounded-xl border border-surface-200 bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">
            {search.trim() ? "No devices match your search." : "Nothing waiting — every DWF device has a clean deadline or has been wiped."}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {pending.map((device) => {
              const state = dwfState(device)
              return (
                <div
                  key={device.id}
                  className="flex items-center gap-3 rounded-xl border border-surface-200 bg-card p-3 shadow-soft"
                >
                  <button type="button" onClick={() => openDevice(device)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <DeviceImage manufacturer={device.manufacturer} className="size-12 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-surface-900">{device.model}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-surface-500">
                        <span className="font-mono">{device.imei}</span>
                        <span>·</span>
                        <span>{device.sku}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="flex flex-col items-end gap-0.5">
                      <Input
                        type="date"
                        value={device.dataWipeDeadline ?? ""}
                        onChange={(e) => handleDeadlineChange(device, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-7 w-[140px] text-xs"
                      />
                      {device.dataWipeDeadline && (
                        <span className="text-[11px]">
                          <DeadlineNote deadline={device.dataWipeDeadline} />
                        </span>
                      )}
                    </div>
                    <Badge variant={state === "overdue" ? "danger" : "warning"} className="rounded-full">
                      {state === "overdue" ? <ShieldAlert className="size-3" /> : null}
                      {state === "overdue" ? "Overdue" : "Pending"}
                    </Badge>
                    <Button size="sm" variant="secondary" onClick={() => handleMarkDone(device)}>
                      <CheckCircle2 className="size-3.5" /> Mark Done
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {allDone.length > 0 && (
          <div className="mt-2">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-surface-700">
                {showAllDone ? "Completed" : "Recently Completed"}
              </h2>
              {allDone.length > 10 && (
                <button
                  type="button"
                  onClick={() => setShowAllDone((prev) => !prev)}
                  className="text-xs font-medium text-brand-600 hover:underline"
                >
                  {showAllDone ? "Show less" : `View All (${allDone.length})`}
                </button>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              {recentlyDone.map((device) => (
                <button
                  key={device.id}
                  type="button"
                  onClick={() => openDevice(device)}
                  className="flex items-center gap-3 rounded-lg border border-surface-200 bg-surface-50 px-3 py-2 text-left hover:bg-surface-100"
                >
                  <div className="min-w-0 flex-1">
                    <span className="truncate text-sm text-surface-700">{device.model}</span>
                    <span className="ml-2 font-mono text-xs text-surface-400">{device.imei}</span>
                  </div>
                  {device.dataWipeDate && (
                    <span className="text-xs text-surface-400">{formatDate(device.dataWipeDate)}</span>
                  )}
                  <Badge variant="success" className="rounded-full">
                    <CheckCircle2 className="size-3" /> Done
                  </Badge>
                </button>
              ))}
            </div>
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

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}