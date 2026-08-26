"use client"

import { useMemo, useState } from "react"

import { Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { DeviceImage } from "@/components/stock/device-image"
import { GradeBadge, StatusChip } from "@/components/stock/device-badges"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import { useLiveSearch } from "@/lib/nav-state"
import type { Device } from "@/types/device"

// Devices not yet graded (intake/testing) and devices actively going through the QC
// checklist (ready_for_qc/qc_failed) both land on the same drawer tab — grading and the
// checklist live side by side there — so they're one combined queue, not two pages.
const PENDING_STATUSES: Device["status"][] = ["intake", "testing", "ready_for_qc", "qc_failed"]

const QC_RESULT_VARIANT = {
  Pass: "success",
  Fail: "danger",
  Pending: "default",
} as const

export function GradingQcPage() {
  const { devices, updateDevice } = useDeviceStore()
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [search, setSearch] = useLiveSearch()

  const pending = useMemo(() => {
    const inQueue = devices.filter((d) => PENDING_STATUSES.includes(d.status))
    const q = search.trim().toLowerCase()
    if (!q) return inQueue
    return inQueue.filter((d) =>
      [d.manufacturer, d.model, d.imei, d.sku].filter(Boolean).join(" ").toLowerCase().includes(q)
    )
  }, [devices, search])

  const { passCount, failCount, passRate } = useMemo(() => {
    const pass = devices.filter((d) => d.qcResult === "Pass").length
    const fail = devices.filter((d) => d.qcResult === "Fail").length
    const resolved = pass + fail
    return { passCount: pass, failCount: fail, passRate: resolved ? (pass / resolved) * 100 : 0 }
  }, [devices])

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
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Grading & QC</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {pending.length} device{pending.length === 1 ? "" : "s"} pending grading or QC.
            {" "}
            {passCount + failCount > 0 && (
              <>
                {passCount} passed · {failCount} failed · {passRate.toFixed(0)}% pass rate.
              </>
            )}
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
            {search.trim() ? "No devices match your search." : "Nothing pending — every device has been graded and cleared QC."}
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {pending.map((device) => {
              const checked = device.qcChecklist.filter((item) => item.passed !== null).length
              const total = device.qcChecklist.length
              return (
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
                      {total > 0 && (
                        <>
                          <span>·</span>
                          <span>{checked}/{total} checked</span>
                        </>
                      )}
                    </div>
                  </div>
                  <GradeBadge grade={device.grade} />
                  {(device.status === "ready_for_qc" || device.status === "qc_failed") && (
                    <Badge variant={QC_RESULT_VARIANT[device.qcResult]}>{device.qcResult}</Badge>
                  )}
                  <StatusChip status={device.status} />
                </button>
              )
            })}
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
