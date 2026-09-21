"use client"

import { type FormEvent, useCallback, useMemo, useState } from "react"
import type { RowSelectionState, VisibilityState } from "@tanstack/react-table"
import { Plus, Store } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Toast, type ToastState } from "@/components/ui/toast"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { DataTable, type Density } from "@/components/stock/data-table"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import { authApi } from "@/lib/api"
import type { Device, DeviceStatus } from "@/types/device"

// Only these two statuses are ever candidates for the wholesaler view — anything earlier in
// the pipeline isn't fit to sell yet, and Sold/Returned/etc. are already gone from stock.
const WHOLESALE_ELIGIBLE_STATUSES: DeviceStatus[] = ["ready_to_list", "listed"]

// Same table as All Devices (same columns, same inline-editable cells, same drawer/delete)
// minus the fields that have no business being shown to (or edited for) a wholesaler
// audience — data wipe status, warranty, fault notes, internal cost, and sale date. The
// Wholesale Visible toggle (hidden by default on the main Stock List) is what's added here.
const HIDDEN_COLUMNS: VisibilityState = {
  dataWipeStatus: false,
  warranty: false,
  faultMentioned: false,
  faultIdentified: false,
  additionalCost: false,
  dateSold: false,
}

interface CreateForm {
  fullName: string
  email: string
  password: string
}

const EMPTY_FORM: CreateForm = { fullName: "", email: "", password: "" }

export function WholesaleManagePage() {
  const { devices, updateDevice, removeDevices } = useDeviceStore()
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(HIDDEN_COLUMNS)
  const [density, setDensity] = useState<Density>("comfortable")
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState("device")
  const [sheetOpen, setSheetOpen] = useState(false)
  const [form, setForm] = useState<CreateForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const eligible = useMemo(
    () => devices.filter((d) => WHOLESALE_ELIGIBLE_STATUSES.includes(d.status)),
    [devices]
  )
  // Mirrors the backend's own re-check (DeviceRepository#findAllByWholesaleVisibleTrueAndStatusIn):
  // wholesaleVisible can go stale (nothing clears it if a device moves on to Sold/back into
  // repair/etc. without another status change resetting it), so counting the flag alone
  // overstates how many devices wholesalers can actually see.
  const visibleCount = devices.filter(
    (d) => d.wholesaleVisible && WHOLESALE_ELIGIBLE_STATUSES.includes(d.status)
  ).length

  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )

  const openDevice = useCallback((device: Device, tab = "device") => {
    setDrawerDeviceId(device.id)
    setDrawerTab(tab)
    setDrawerOpen(true)
  }, [])

  const handleUpdateDevice = useCallback(
    async (id: string, patch: Partial<Device>) => {
      try {
        await updateDevice(id, patch)
        return true
      } catch (err) {
        notify(err instanceof Error ? err.message : "Failed to save device.", "info")
        return false
      }
    },
    [updateDevice]
  )

  const handleDeleteDevice = useCallback(
    async (device: Device) => {
      if (!window.confirm(`Delete device ${device.sku}? This can't be undone.`)) return
      try {
        const { failed } = await removeDevices([device.id])
        notify(failed > 0 ? `Failed to delete ${device.sku}.` : `${device.sku} deleted.`, failed > 0 ? "info" : "success")
      } catch (err) {
        notify(err instanceof Error ? err.message : "Failed to delete device.", "info")
      }
    },
    [removeDevices]
  )

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      await authApi.createAccount({ ...form, role: "wholesaler" })
      notify(`Wholesaler account created for ${form.fullName}.`)
      setForm(EMPTY_FORM)
      setSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create account.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Wholesale</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {visibleCount} device{visibleCount === 1 ? "" : "s"} currently visible to wholesalers.
            </p>
          </div>
          <Button onClick={() => setSheetOpen(true)}>
            <Plus className="size-4" /> Create Wholesaler Account
          </Button>
        </div>

        <div className="flex items-center justify-end">
          <div className="flex items-center gap-1 rounded-lg bg-surface-100 p-1 text-xs font-medium">
            {(["comfortable", "compact"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={
                  "rounded-md px-2.5 py-1 capitalize transition-colors " +
                  (density === d ? "bg-card text-surface-800 shadow-sm" : "text-surface-500 hover:text-surface-700")
                }
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          data={eligible}
          onOpenDevice={openDevice}
          onUpdateDevice={handleUpdateDevice}
          onDeleteDevice={handleDeleteDevice}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          density={density}
        />
      </div>

      <DeviceDrawer
        device={drawerDevice}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialTab={drawerTab}
        onUpdateDevice={handleUpdateDevice}
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2"><Store className="size-4" /> Create Wholesaler Account</SheetTitle>
            <SheetDescription>
              Gives this person their own login to a restricted view — SKU, grade, colour,
              manufacturer, and status only, for devices marked visible above.
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleCreate} className="flex flex-1 flex-col gap-4 px-6 py-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ws-name">Full Name</Label>
              <Input
                id="ws-name"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ws-email">Email</Label>
              <Input
                id="ws-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ws-password">Password</Label>
              <Input
                id="ws-password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                required
              />
            </div>
            {formError && <p className="text-sm text-danger-600">{formError}</p>}
            <SheetFooter className="mt-auto px-0">
              <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>{submitting ? "Creating…" : "Create Account"}</Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
