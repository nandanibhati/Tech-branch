"use client"

import { type FormEvent, useMemo, useState } from "react"
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, Package, PackageOpen, Pencil, Plus, Trash2, Wallet } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Toast, type ToastState } from "@/components/ui/toast"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { DeviceImage } from "@/components/stock/device-image"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import { usePartsStore } from "@/lib/parts-store"
import { cn } from "@/lib/utils"
import { formatGBP } from "@/lib/format"
import type { Device } from "@/types/device"
import type { Part } from "@/types/part"

interface PartFormState {
  name: string
  sku: string
  category: string
  quantityInStock: string
  reorderLevel: string
  unitCost: string
  supplier: string
  notes: string
}

const EMPTY_PART_FORM: PartFormState = {
  name: "",
  sku: "",
  category: "",
  quantityInStock: "0",
  reorderLevel: "5",
  unitCost: "0",
  supplier: "",
  notes: "",
}

function formFromPart(part: Part): PartFormState {
  return {
    name: part.name,
    sku: part.sku ?? "",
    category: part.category ?? "",
    quantityInStock: String(part.quantityInStock),
    reorderLevel: String(part.reorderLevel),
    unitCost: String(part.unitCost),
    supplier: part.supplier ?? "",
    notes: part.notes ?? "",
  }
}

function slugify(name: string) {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

export function PartsPage() {
  const { parts, addPart, updatePart, removePart, consumePart } = usePartsStore()
  const { devices, updateDevice } = useDeviceStore()
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const [editSheetOpen, setEditSheetOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<PartFormState>(EMPTY_PART_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [adjustPart, setAdjustPart] = useState<Part | null>(null)
  const [adjustMode, setAdjustMode] = useState<"use" | "restock">("use")
  const [adjustQty, setAdjustQty] = useState("1")
  const [adjustDeviceRef, setAdjustDeviceRef] = useState("")
  const [adjustNote, setAdjustNote] = useState("")
  const [adjustError, setAdjustError] = useState<string | null>(null)
  const [adjusting, setAdjusting] = useState(false)

  const set = <K extends keyof PartFormState>(key: K, value: PartFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const openAddSheet = () => {
    setEditingId(null)
    setForm(EMPTY_PART_FORM)
    setFormError(null)
    setEditSheetOpen(true)
  }

  const openEditSheet = (part: Part) => {
    setEditingId(part.id)
    setForm(formFromPart(part))
    setFormError(null)
    setEditSheetOpen(true)
  }

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) {
      setFormError("Part name is required.")
      return
    }

    setSubmitting(true)
    try {
      if (editingId) {
        await updatePart(editingId, {
          name,
          sku: form.sku.trim() || undefined,
          category: form.category.trim() || undefined,
          quantityInStock: Number(form.quantityInStock) || 0,
          reorderLevel: Number(form.reorderLevel) || 0,
          unitCost: Number(form.unitCost) || 0,
          supplier: form.supplier.trim() || undefined,
          notes: form.notes.trim() || undefined,
        })
        notify(`${name} updated.`)
      } else {
        const id = `${slugify(name)}-${Date.now().toString(36)}`
        await addPart({
          id,
          name,
          sku: form.sku.trim() || undefined,
          category: form.category.trim() || undefined,
          quantityInStock: Number(form.quantityInStock) || 0,
          reorderLevel: Number(form.reorderLevel) || 0,
          unitCost: Number(form.unitCost) || 0,
          supplier: form.supplier.trim() || undefined,
          notes: form.notes.trim() || undefined,
          usageLog: [],
        })
        notify(`${name} added to parts inventory.`)
      }
      setEditSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save part.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (part: Part) => {
    try {
      await removePart(part.id)
      notify(`${part.name} removed.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to remove part.", "info")
    }
  }

  const openAdjust = (part: Part, mode: "use" | "restock") => {
    setAdjustPart(part)
    setAdjustMode(mode)
    setAdjustQty("1")
    setAdjustDeviceRef("")
    setAdjustNote("")
    setAdjustError(null)
  }

  const handleAdjustSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!adjustPart) return
    const qty = Number(adjustQty)
    if (!Number.isFinite(qty) || qty <= 0) {
      setAdjustError("Quantity must be a positive number.")
      return
    }

    setAdjusting(true)
    try {
      if (adjustMode === "use") {
        await consumePart(adjustPart.id, {
          quantity: qty,
          deviceRef: adjustDeviceRef.trim() || undefined,
          note: adjustNote.trim() || undefined,
        })
        notify(`Used ${qty} × ${adjustPart.name}.`)

        // A part sold/used against a device that's sitting in the Parts Only holding
        // list means that device has now been stripped for value — close it out and
        // let it leave the Parts Only page back into the regular devices pool.
        const ref = adjustDeviceRef.trim().toLowerCase()
        if (ref) {
          const partedDevice = devices.find(
            (d) => d.status === "parts_only" && (d.sku.toLowerCase() === ref || d.imei.toLowerCase() === ref)
          )
          if (partedDevice) {
            await updateDevice(partedDevice.id, {
              status: "sold",
              dateSold: partedDevice.dateSold ?? new Date().toISOString().slice(0, 10),
            })
          }
        }
      } else {
        await updatePart(adjustPart.id, { quantityInStock: adjustPart.quantityInStock + qty })
        notify(`Restocked ${qty} × ${adjustPart.name}.`)
      }
      setAdjustPart(null)
    } catch (err) {
      setAdjustError(err instanceof Error ? err.message : "Failed to adjust stock.")
    } finally {
      setAdjusting(false)
    }
  }

  const sorted = useMemo(() => parts.slice().sort((a, b) => a.name.localeCompare(b.name)), [parts])
  const lowStock = useMemo(() => parts.filter((p) => p.quantityInStock <= p.reorderLevel), [parts])
  const totalUnits = useMemo(() => parts.reduce((s, p) => s + p.quantityInStock, 0), [parts])
  const totalValue = useMemo(() => parts.reduce((s, p) => s + p.quantityInStock * p.unitCost, 0), [parts])

  // Devices marked "Parts Only" leave the sellable Stock List and land here for the
  // parts team to salvage from.
  const partedOutDevices = useMemo(() => devices.filter((d) => d.status === "parts_only"), [devices])
  const [deviceDrawerId, setDeviceDrawerId] = useState<string | null>(null)
  const [deviceDrawerOpen, setDeviceDrawerOpen] = useState(false)
  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === deviceDrawerId) ?? null,
    [devices, deviceDrawerId]
  )
  const openDeviceDrawer = (device: Device) => {
    setDeviceDrawerId(device.id)
    setDeviceDrawerOpen(true)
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

  const tiles: StatTileData[] = [
    { label: "Distinct Parts", value: String(parts.length), icon: Package, tone: "blue" },
    { label: "Total Units", value: String(totalUnits), icon: Package, tone: "purple" },
    { label: "Inventory Value", value: formatGBP(totalValue), icon: Wallet, tone: "green" },
    { label: "Low Stock", value: String(lowStock.length), icon: AlertTriangle, tone: "orange" },
  ]

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Parts Inventory</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Spare parts stock — log usage against repairs and restock as it comes in.
            </p>
          </div>
          <Button onClick={openAddSheet}>
            <Plus className="size-4" /> Add Part
          </Button>
        </div>

        <StatTileRow tiles={tiles} />

        <div className="rounded-xl border border-surface-200 bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-auto">Part</TableHead>
                <TableHead className="w-28">SKU</TableHead>
                <TableHead className="w-28">Category</TableHead>
                <TableHead className="w-28">Qty in Stock</TableHead>
                <TableHead className="w-28">Reorder Level</TableHead>
                <TableHead className="w-24">Unit Cost</TableHead>
                <TableHead className="w-32">Supplier</TableHead>
                <TableHead className="w-44 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((part) => {
                const low = part.quantityInStock <= part.reorderLevel
                return (
                  <TableRow key={part.id}>
                    <TableCell className="font-medium text-surface-900">{part.name}</TableCell>
                    <TableCell>{part.sku || "—"}</TableCell>
                    <TableCell>{part.category || "—"}</TableCell>
                    <TableCell>
                      <span className={cn("font-medium", low ? "text-danger-600" : "text-surface-800")}>
                        {part.quantityInStock}
                      </span>
                      {low && (
                        <span className="ml-1.5 rounded-full bg-danger-50 px-1.5 py-0.5 text-[10px] font-semibold text-danger-600">
                          LOW
                        </span>
                      )}
                    </TableCell>
                    <TableCell>{part.reorderLevel}</TableCell>
                    <TableCell>{formatGBP(part.unitCost)}</TableCell>
                    <TableCell>{part.supplier || "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" title="Use" onClick={() => openAdjust(part, "use")}>
                          <ArrowDownCircle className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Restock" onClick={() => openAdjust(part, "restock")}>
                          <ArrowUpCircle className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Edit" onClick={() => openEditSheet(part)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Delete" onClick={() => handleDelete(part)}>
                          <Trash2 className="size-4 text-danger-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
              {sorted.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    No parts yet. Add one to start tracking stock.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-2">
            <PackageOpen className="size-4 text-surface-500" />
            <h2 className="text-sm font-semibold text-surface-900">
              Devices Being Parted Out ({partedOutDevices.length})
            </h2>
          </div>
          <div className="rounded-xl border border-surface-200 bg-card shadow-soft">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-auto">Device</TableHead>
                  <TableHead className="w-28">SKU</TableHead>
                  <TableHead className="w-40">IMEI</TableHead>
                  <TableHead className="w-24">Colour</TableHead>
                  <TableHead className="w-28">Battery</TableHead>
                  <TableHead className="w-40">Fault</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partedOutDevices.map((d) => (
                  <TableRow key={d.id} className="cursor-pointer" onClick={() => openDeviceDrawer(d)}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <DeviceImage manufacturer={d.manufacturer} className="size-8 shrink-0" />
                        <span className="font-medium text-surface-900">{d.manufacturer} {d.model}</span>
                      </div>
                    </TableCell>
                    <TableCell>{d.sku}</TableCell>
                    <TableCell className="font-mono text-xs">{d.imei}</TableCell>
                    <TableCell>{d.colour || "—"}</TableCell>
                    <TableCell>{d.batteryHealth !== undefined ? `${d.batteryHealth}%` : "—"}</TableCell>
                    <TableCell className="text-surface-500">{d.faultIdentified || d.faultMentioned || "—"}</TableCell>
                  </TableRow>
                ))}
                {partedOutDevices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                      No devices currently marked Parts Only.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      <DeviceDrawer
        device={drawerDevice}
        open={deviceDrawerOpen}
        onOpenChange={setDeviceDrawerOpen}
        initialTab="device"
        onUpdateDevice={handleUpdateDevice}
      />

      <Sheet open={editSheetOpen} onOpenChange={setEditSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleFormSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>{editingId ? "Edit Part" : "Add Part"}</SheetTitle>
              <SheetDescription>
                {editingId ? "Update this part's stock details." : "Track a new spare part in inventory."}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="partName">Name *</Label>
                <Input
                  id="partName"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. iPhone 13 LCD Assembly"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="partSku">SKU</Label>
                  <Input id="partSku" value={form.sku} onChange={(e) => set("sku", e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="partCategory">Category</Label>
                  <Input
                    id="partCategory"
                    value={form.category}
                    onChange={(e) => set("category", e.target.value)}
                    placeholder="e.g. Screens"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="partQty">Qty in Stock</Label>
                  <Input
                    id="partQty"
                    type="number"
                    min={0}
                    value={form.quantityInStock}
                    onChange={(e) => set("quantityInStock", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="partReorder">Reorder Level</Label>
                  <Input
                    id="partReorder"
                    type="number"
                    min={0}
                    value={form.reorderLevel}
                    onChange={(e) => set("reorderLevel", e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="partUnitCost">Unit Cost (£)</Label>
                  <Input
                    id="partUnitCost"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.unitCost}
                    onChange={(e) => set("unitCost", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="partSupplier">Supplier</Label>
                  <Input id="partSupplier" value={form.supplier} onChange={(e) => set("supplier", e.target.value)} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="partNotes">Notes</Label>
                <Textarea id="partNotes" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
              </div>
              {formError && <p className="text-sm text-danger-600">{formError}</p>}
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setEditSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : editingId ? "Save Changes" : "Add Part"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <Sheet open={!!adjustPart} onOpenChange={(open) => !open && setAdjustPart(null)}>
        <SheetContent widthClassName="w-full sm:max-w-sm">
          <form onSubmit={handleAdjustSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>{adjustMode === "use" ? "Use Part" : "Restock Part"}</SheetTitle>
              <SheetDescription>{adjustPart?.name}</SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="adjustQty">Quantity *</Label>
                <Input
                  id="adjustQty"
                  type="number"
                  min={1}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  required
                />
              </div>
              {adjustMode === "use" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="adjustDeviceRef">Device (SKU / IMEI)</Label>
                  <Input
                    id="adjustDeviceRef"
                    value={adjustDeviceRef}
                    onChange={(e) => setAdjustDeviceRef(e.target.value)}
                    placeholder="Optional — which device this went into"
                  />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="adjustNote">Note</Label>
                <Textarea id="adjustNote" value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} />
              </div>
              {adjustPart && adjustMode === "use" && (
                <p className="text-xs text-muted-foreground">{adjustPart.quantityInStock} currently in stock.</p>
              )}
              {adjustError && <p className="text-sm text-danger-600">{adjustError}</p>}
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setAdjustPart(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={adjusting}>
                {adjusting ? "Saving…" : adjustMode === "use" ? "Use Part" : "Restock"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}