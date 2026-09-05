"use client"

import { type FormEvent, useMemo, useState } from "react"
import { Plus, Store } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Toast, type ToastState } from "@/components/ui/toast"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { DeviceImage } from "@/components/stock/device-image"
import { useDeviceStore } from "@/lib/device-store"
import { authApi } from "@/lib/api"
import type { Device, DeviceStatus } from "@/types/device"

// Only these two statuses are ever candidates for the wholesaler view — anything earlier in
// the pipeline isn't fit to sell yet, and Sold/Returned/etc. are already gone from stock.
const WHOLESALE_ELIGIBLE_STATUSES: DeviceStatus[] = ["ready_to_list", "listed"]

interface CreateForm {
  fullName: string
  email: string
  password: string
}

const EMPTY_FORM: CreateForm = { fullName: "", email: "", password: "" }

export function WholesaleManagePage() {
  const { devices, updateDevice } = useDeviceStore()
  const [search, setSearch] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [form, setForm] = useState<CreateForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const eligible = useMemo(() => {
    const list = devices.filter((d) => WHOLESALE_ELIGIBLE_STATUSES.includes(d.status))
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter((d) =>
      [d.manufacturer, d.model, d.sku, d.colour].filter(Boolean).join(" ").toLowerCase().includes(q)
    )
  }, [devices, search])

  const visibleCount = devices.filter((d) => d.wholesaleVisible).length

  const toggleVisible = async (device: Device) => {
    setBusyId(device.id)
    try {
      await updateDevice(device.id, { wholesaleVisible: !device.wholesaleVisible })
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update visibility.", "info")
    } finally {
      setBusyId(null)
    }
  }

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
      <div className="flex flex-col gap-5 p-6">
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

        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by SKU, model, or colour…"
          className="h-9 max-w-sm"
        />

        <div className="overflow-hidden rounded-xl border border-surface-200 bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Colour</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Visible to Wholesalers</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {eligible.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    No Ready to List or Listed devices right now.
                  </TableCell>
                </TableRow>
              ) : (
                eligible.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <DeviceImage manufacturer={d.manufacturer} className="size-7 shrink-0" />
                        <span className="font-medium text-surface-900">{d.manufacturer} {d.model}</span>
                      </div>
                    </TableCell>
                    <TableCell>{d.sku}</TableCell>
                    <TableCell>{d.grade.screen}/{d.grade.body}</TableCell>
                    <TableCell>{d.colour}</TableCell>
                    <TableCell>
                      <Badge variant="brand">{d.status === "listed" ? "Listed" : "Ready to List"}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={d.wholesaleVisible}
                        onCheckedChange={() => toggleVisible(d)}
                        disabled={busyId === d.id}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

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
