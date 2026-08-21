"use client"

import { type FormEvent, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, ShoppingCart } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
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
import { PurchaseOrderStatusChip } from "@/components/purchase/purchase-order-badges"
import { useDeviceStore } from "@/lib/device-store"
import { usePurchaseOrderStore } from "@/lib/purchase-order-store"
import { useSettingsStore } from "@/lib/settings-store"
import { formatDate, formatGBP } from "@/lib/format"
import { PURCHASE_ORDER_STATUS_META, type PurchaseOrder, type PurchaseOrderStatus } from "@/types/purchase-order"

interface FormState {
  poNumber: string
  supplier: string
  orderDate: string
  expectedDate: string
  expectedQuantity: string
  expectedCost: string
  notes: string
}

function nextPoNumber(existing: PurchaseOrder[]): string {
  const year = new Date().getFullYear()
  const nums = existing
    .map((po) => po.poNumber.match(new RegExp(`^PO-${year}-(\\d+)$`)))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => Number(m[1]))
  const next = (nums.length ? Math.max(...nums) : 0) + 1
  return `PO-${year}-${String(next).padStart(3, "0")}`
}

// The next-number suggestion is computed client-side from whatever's currently loaded,
// so two POs created close together (or from stale state in two tabs) can collide — the
// id is unique server-side, so a collision fails loudly rather than overwriting anything,
// but we can just retry with the next number instead of making the user do it by hand.
function bumpPoNumber(poNumber: string): string {
  const match = poNumber.match(/^(.*?)(\d+)$/)
  if (!match) return `${poNumber}-2`
  const [, prefix, digits] = match
  const next = String(Number(digits) + 1).padStart(digits.length, "0")
  return `${prefix}${next}`
}

function initialForm(existing: PurchaseOrder[]): FormState {
  return {
    poNumber: nextPoNumber(existing),
    supplier: "",
    orderDate: new Date().toISOString().slice(0, 10),
    expectedDate: "",
    expectedQuantity: "1",
    expectedCost: "0",
    notes: "",
  }
}

export function PurchasePage() {
  const router = useRouter()
  const { devices } = useDeviceStore()
  const { purchaseOrders, addPurchaseOrder, updatePurchaseOrder } = usePurchaseOrderStore()
  const { settings } = useSettingsStore()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [form, setForm] = useState<FormState>(() => initialForm(purchaseOrders))
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  const receivedCountByPo = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of devices) {
      if (!d.purchaseOrderId) continue
      counts.set(d.purchaseOrderId, (counts.get(d.purchaseOrderId) ?? 0) + 1)
    }
    return counts
  }, [devices])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const openSheet = () => {
    setForm(initialForm(purchaseOrders))
    setError(null)
    setSheetOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const supplier = form.supplier.trim()
    let poNumber = form.poNumber.trim()
    if (!poNumber || !supplier) {
      setError("PO Number and Supplier are required.")
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      let created: PurchaseOrder | null = null
      for (let attempt = 0; attempt < 5 && !created; attempt++) {
        try {
          created = await addPurchaseOrder({
            id: poNumber,
            poNumber,
            supplier,
            status: "pending",
            orderDate: form.orderDate || new Date().toISOString().slice(0, 10),
            expectedDate: form.expectedDate || undefined,
            expectedQuantity: Number(form.expectedQuantity) || 1,
            expectedCost: Number(form.expectedCost) || 0,
            notes: form.notes.trim() || undefined,
          })
        } catch (err) {
          const isDuplicate = err instanceof Error && /already exists/i.test(err.message)
          if (!isDuplicate) throw err
          poNumber = bumpPoNumber(poNumber)
        }
      }
      if (!created) throw new Error(`PO number was taken and retrying didn't find a free one — try "${poNumber}".`)
      setSheetOpen(false)
      router.push(`/purchase/${encodeURIComponent(created.id)}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create purchase order.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (po: PurchaseOrder, status: PurchaseOrderStatus) => {
    try {
      await updatePurchaseOrder(po.id, {
        status,
        receivedDate: status === "received" ? new Date().toISOString().slice(0, 10) : po.receivedDate,
      })
    } catch (err) {
      setToast({ id: Date.now(), message: err instanceof Error ? err.message : "Failed to update status.", variant: "info" })
    }
  }

  const sorted = useMemo(
    () => purchaseOrders.slice().sort((a, b) => b.orderDate.localeCompare(a.orderDate)),
    [purchaseOrders]
  )

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Purchase Orders</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Log stock you've ordered from suppliers, then receive it into inventory as it arrives.
            </p>
          </div>
          <Button onClick={openSheet}>
            <Plus className="size-4" /> New Purchase Order
          </Button>
        </div>

        <div className="rounded-xl border border-surface-200 bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO Number</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Order Date</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Expected Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((po) => (
                <TableRow
                  key={po.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/purchase/${encodeURIComponent(po.id)}`)}
                >
                  <TableCell className="font-medium text-brand-700">{po.poNumber}</TableCell>
                  <TableCell>{po.supplier}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select value={po.status} onValueChange={(v) => handleStatusChange(po, v as PurchaseOrderStatus)}>
                      <SelectTrigger className="h-8 w-[140px]">
                        <PurchaseOrderStatusChip status={po.status} />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(PURCHASE_ORDER_STATUS_META).map(([value, meta]) => (
                          <SelectItem key={value} value={value}>{meta.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>{formatDate(po.orderDate)}</TableCell>
                  <TableCell>
                    {receivedCountByPo.get(po.id) ?? 0} of {po.expectedQuantity}
                  </TableCell>
                  <TableCell>{formatGBP(po.expectedCost)}</TableCell>
                </TableRow>
              ))}
              {sorted.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No purchase orders yet. Create one to start tracking stock on order.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <ShoppingCart className="size-4" /> New Purchase Order
              </SheetTitle>
              <SheetDescription>Log an order placed with a supplier before it arrives.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="poNumber">PO Number *</Label>
                <Input id="poNumber" value={form.poNumber} onChange={(e) => set("poNumber", e.target.value)} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="supplier">Supplier *</Label>
                <Input
                  id="supplier"
                  list="po-supplier-options"
                  value={form.supplier}
                  onChange={(e) => set("supplier", e.target.value)}
                  placeholder="e.g. CellXchange Wholesale Ltd"
                  required
                />
                <datalist id="po-supplier-options">
                  {settings.suppliers.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="orderDate">Order Date</Label>
                  <Input id="orderDate" type="date" value={form.orderDate} onChange={(e) => set("orderDate", e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="expectedDate">Expected Date</Label>
                  <Input
                    id="expectedDate"
                    type="date"
                    value={form.expectedDate}
                    onChange={(e) => set("expectedDate", e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="expectedQuantity">Expected Quantity</Label>
                  <Input
                    id="expectedQuantity"
                    type="number"
                    min={1}
                    value={form.expectedQuantity}
                    onChange={(e) => set("expectedQuantity", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="expectedCost">Expected Cost (£)</Label>
                  <Input
                    id="expectedCost"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.expectedCost}
                    onChange={(e) => set("expectedCost", e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
              </div>
              {error && <p className="text-sm text-danger-600">{error}</p>}
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating…" : "Create Purchase Order"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
