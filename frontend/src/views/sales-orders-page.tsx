"use client"

import { type FormEvent, useMemo, useRef, useState } from "react"
import * as XLSX from "xlsx"
import { Download, Monitor, Pencil, Plus, Trash2, Wallet } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { StatTile, type StatTileData } from "@/components/stock/stat-tiles"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import { useLiveSearch } from "@/lib/nav-state"
import { useOrderStore } from "@/lib/order-store"
import { cn } from "@/lib/utils"
import { formatDate, formatGBP } from "@/lib/format"
import type { Device } from "@/types/device"
import { ORDER_STATUSES, ORDER_STATUS_TONE, REVENUE_EXCLUDED_STATUSES, type Order, type OrderStatus } from "@/types/order"

const TONE_VARIANT = {
  neutral: "default",
  info: "info",
  warning: "warning",
  success: "success",
  danger: "danger",
  brand: "brand",
} as const

interface FormState {
  site: string
  orderId: string
  sku: string
  product: string
  date: string
  employeeName: string
  status: OrderStatus
  quantity: string
  sellingPrice: string
  costPrice: string
  ebayFee: string
  adFee: string
  deliveryCost: string
  trackingNo: string
  courierScanned: "Yes" | "No"
  notes: string
}

const EMPTY_FORM: FormState = {
  site: "",
  orderId: "",
  sku: "",
  product: "",
  date: new Date().toISOString().slice(0, 10),
  employeeName: "",
  status: "Pending",
  quantity: "1",
  sellingPrice: "0",
  costPrice: "0",
  ebayFee: "0",
  adFee: "0",
  deliveryCost: "0",
  trackingNo: "",
  courierScanned: "No",
  notes: "",
}

function formFromOrder(o: Order): FormState {
  return {
    site: o.site,
    orderId: o.orderId,
    sku: o.sku ?? "",
    product: o.product ?? "",
    date: o.date ?? "",
    employeeName: o.employeeName ?? "",
    status: o.status,
    quantity: String(o.quantity),
    sellingPrice: String(o.sellingPrice),
    costPrice: String(o.costPrice),
    ebayFee: String(o.ebayFee),
    adFee: String(o.adFee),
    deliveryCost: String(o.deliveryCost),
    trackingNo: o.trackingNo ?? "",
    courierScanned: o.courierScanned,
    notes: o.notes ?? "",
  }
}

export function SalesOrdersPage() {
  const { orders, addOrder, updateOrder, removeOrder, importOrders } = useOrderStore()
  const { devices, updateDevice } = useDeviceStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )

  // Orders don't store a device id — the SKU typed (or auto-filled) on the order is the
  // only link back to stock, so that's what we match on to show the real device record
  // instead of just the sale-side fields already visible in the table.
  const openOrderDevice = (order: Order) => {
    const sku = order.sku?.trim().toLowerCase()
    const device = sku ? devices.find((d) => d.sku.trim().toLowerCase() === sku) : undefined
    if (!device) {
      notify(`No matching device found for SKU "${order.sku || "—"}".`, "info")
      return
    }
    setDrawerDeviceId(device.id)
    setDrawerOpen(true)
  }

  const handleUpdateDevice = async (id: string, patch: Partial<Device>) => {
    try {
      await updateDevice(id, patch)
      return true
    } catch (err) {
      console.error("Failed to update device:", err)
      return false
    }
  }

  const [search, setSearch] = useLiveSearch()
  const [siteFilter, setSiteFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  // A SKU with no matching Product typed in stayed blank forever — the row's device-details
  // line only renders when product is non-empty, so an order entered by SKU alone silently
  // showed no device info at all. Auto-fills Product from the matching device the moment a
  // real SKU is typed, but only when the field is still blank/untouched — never overwrites
  // something the user already typed themselves.
  const handleSkuChange = (value: string) => {
    setForm((prev) => {
      if (prev.product.trim()) return { ...prev, sku: value }
      const match = devices.find((d) => d.sku.trim().toLowerCase() === value.trim().toLowerCase())
      return { ...prev, sku: value, product: match ? `${match.manufacturer} ${match.model}` : prev.product }
    })
  }

  const siteOptions = useMemo(() => [...new Set(orders.map((o) => o.site))].sort(), [orders])

  const statusCounts = useMemo(() => {
    const counts = new Map<OrderStatus, number>()
    for (const o of orders) counts.set(o.status, (counts.get(o.status) ?? 0) + 1)
    return counts
  }, [orders])
  const scannedCount = useMemo(() => orders.filter((o) => o.courierScanned === "Yes").length, [orders])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((o) => {
      if (q) {
        const haystack = [o.orderId, o.sku, o.product].filter(Boolean).join(" ").toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (siteFilter !== "all" && o.site !== siteFilter) return false
      if (statusFilter !== "all" && o.status !== statusFilter) return false
      if (o.date) {
        // Compare as plain "YYYY-MM-DD" strings, not Date objects — o.date parses as UTC
        // midnight while `${dateFrom}T00:00:00` parses in local time, so mixing the two
        // could wrongly include/exclude orders right at the start/end of the range
        // depending on the browser's timezone offset. Lexicographic comparison sidesteps
        // that entirely since ISO dates sort the same way as strings and as calendar days.
        if (dateFrom && o.date < dateFrom) return false
        if (dateTo && o.date > dateTo) return false
      } else if (dateFrom || dateTo) {
        return false
      }
      return true
    })
  }, [orders, search, siteFilter, statusFilter, dateFrom, dateTo])

  const totalRevenue = useMemo(
    () =>
      filtered
        .filter((o) => !REVENUE_EXCLUDED_STATUSES.includes(o.status))
        .reduce((sum, o) => sum + o.revenue, 0),
    [filtered]
  )

  const hasActiveFilters = Boolean(search || siteFilter !== "all" || statusFilter !== "all" || dateFrom || dateTo)
  const clearFilters = () => {
    setSearch("")
    setSiteFilter("all")
    setStatusFilter("all")
    setDateFrom("")
    setDateTo("")
  }

  const topTiles: StatTileData[] = [
    { label: "currently shown", value: String(filtered.length), icon: Monitor, tone: "blue" },
    { label: "gross sales", value: formatGBP(totalRevenue), icon: Wallet, tone: "orange" },
  ]

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setSheetOpen(true)
  }

  const openEdit = (order: Order) => {
    setEditingId(order.id)
    setForm(formFromOrder(order))
    setFormError(null)
    setSheetOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const site = form.site.trim()
    const orderIdValue = form.orderId.trim()
    if (!site || !orderIdValue) {
      setFormError("Site and Order ID are required.")
      return
    }

    const quantity = Number(form.quantity) || 1
    const sellingPrice = Number(form.sellingPrice) || 0
    const costPrice = Number(form.costPrice) || 0
    const ebayFee = Number(form.ebayFee) || 0
    const adFee = Number(form.adFee) || 0
    const deliveryCost = Number(form.deliveryCost) || 0
    const revenue = quantity * sellingPrice
    const totalCost = quantity * costPrice + ebayFee + adFee + deliveryCost
    const profit = revenue - totalCost
    const margin = revenue > 0 ? Number(((profit / revenue) * 100).toFixed(2)) : 0

    const payload = {
      site,
      orderId: orderIdValue,
      sku: form.sku.trim() || undefined,
      product: form.product.trim() || undefined,
      date: form.date || undefined,
      employeeName: form.employeeName.trim() || undefined,
      status: form.status,
      quantity,
      sellingPrice,
      costPrice,
      ebayFee,
      adFee,
      deliveryCost,
      revenue,
      profit,
      margin,
      trackingNo: form.trackingNo.trim() || undefined,
      courierScanned: form.courierScanned,
      notes: form.notes.trim() || undefined,
    }

    setSubmitting(true)
    try {
      if (editingId) {
        await updateOrder(editingId, payload)
        notify(`Order ${orderIdValue} updated.`)
      } else {
        await addOrder({ id: crypto.randomUUID(), ...payload })
        notify(`Order ${orderIdValue} added.`)
      }
      setSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save order.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (order: Order) => {
    if (!window.confirm(`Delete order ${order.orderId}? This can't be undone.`)) return
    try {
      await removeOrder(order.id)
      notify(`Order ${order.orderId} deleted.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete order.", "info")
    }
  }

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const data = evt.target?.result
        const workbook = XLSX.read(data, { type: "binary" })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet)
        if (rows.length === 0) {
          notify(`No rows found in ${file.name}.`, "info")
          return
        }
        const count = await importOrders(rows)
        notify(`Imported ${count} order${count === 1 ? "" : "s"} from ${file.name}.`)
      } catch (err) {
        notify(err instanceof Error ? err.message : `Failed to import ${file.name}.`, "info")
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
    }
    reader.readAsBinaryString(file)
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Sales & Orders</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {orders.length} total order{orders.length === 1 ? "" : "s"} across all channels.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label>
              <Button variant="secondary" size="sm" asChild>
                <span className="cursor-pointer">
                  <Download className="size-4" /> Import Excel
                </span>
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleExcelUpload}
                className="hidden"
              />
            </label>
            <Button size="sm" onClick={openAdd}>
              <Plus className="size-4" /> Add Order
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {topTiles.map((t) => (
            <StatTile key={t.label} {...t} />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[...ORDER_STATUSES, "Scanned" as const].map((s) => {
            const isScanned = s === "Scanned"
            const tone = isScanned ? "neutral" : ORDER_STATUS_TONE[s as OrderStatus]
            const count = isScanned ? scannedCount : (statusCounts.get(s as OrderStatus) ?? 0)
            const active = statusFilter === s
            return (
              <button
                key={s}
                type="button"
                disabled={isScanned}
                onClick={() => !isScanned && setStatusFilter(active ? "all" : s)}
                className={cn(
                  "rounded-xl border p-3.5 text-left shadow-soft transition-colors",
                  isScanned ? "cursor-default" : "hover:bg-surface-50",
                  active ? "border-brand-400 bg-brand-50" : "border-surface-200 bg-card"
                )}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-surface-500">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      tone === "success" && "bg-success-500",
                      tone === "warning" && "bg-warning-500",
                      tone === "danger" && "bg-danger-500",
                      tone === "info" && "bg-accent-blue-500",
                      tone === "brand" && "bg-brand-500",
                      tone === "neutral" && "bg-surface-400"
                    )}
                  />
                  {s}
                </div>
                <div className="mt-1 text-2xl font-semibold text-surface-900">{count}</div>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-surface-200 bg-card p-3 shadow-soft">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, SKU or Product..."
            className="h-9 max-w-xs flex-1"
          />
          <Select value={siteFilter} onValueChange={setSiteFilter}>
            <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sites</SelectItem>
              {siteOptions.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-9 w-[150px]" />
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-9 w-[150px]" />
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>Clear</Button>
          )}
        </div>

        <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-success-500" /> Live Orders
          </span>
          <span>{filtered.length} / {orders.length} shown</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-surface-200 bg-card shadow-soft">
          <Table className="min-w-[1500px] table-auto">
            <TableHeader>
              <TableRow>
                <TableHead>Site</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Order ID</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Profit</TableHead>
                <TableHead>Tracking</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Courier</TableHead>
                <TableHead>Employee</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => (
                <TableRow
                  key={o.id}
                  onClick={() => openOrderDevice(o)}
                  className={cn("cursor-pointer", o.status === "Cancelled" && "opacity-50")}
                >
                  <TableCell className="font-medium text-surface-900">{o.site}</TableCell>
                  <TableCell>{o.date ? formatDate(o.date) : "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{o.orderId}</TableCell>
                  <TableCell>
                    <div className="text-xs">
                      <div className="font-mono">{o.sku || "—"}</div>
                      {o.product && <div className="text-surface-400">{o.product}</div>}
                    </div>
                  </TableCell>
                  <TableCell>{o.quantity}</TableCell>
                  <TableCell>{formatGBP(o.sellingPrice)}</TableCell>
                  <TableCell className="text-surface-500">{formatGBP(o.costPrice)}</TableCell>
                  <TableCell>{formatGBP(o.revenue)}</TableCell>
                  <TableCell className={o.profit < 0 ? "text-danger-600" : "text-success-700"}>
                    {formatGBP(o.profit)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-surface-500">{o.trackingNo || "—"}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <details>
                      <summary className="cursor-pointer text-xs font-medium text-brand-700">
                        {o.notes ? "View Note" : "Add Note"}
                      </summary>
                      <div className="mt-1.5 max-w-[220px] rounded-md border border-surface-200 bg-surface-50 p-2 text-xs whitespace-pre-wrap text-surface-600">
                        {o.notes || "No notes."}
                      </div>
                    </details>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select value={o.status} onValueChange={(v) => updateOrder(o.id, { status: v as OrderStatus })}>
                      <SelectTrigger size="sm" className="w-[130px]">
                        <Badge variant={TONE_VARIANT[ORDER_STATUS_TONE[o.status]]} className="rounded-full px-2">
                          {o.status}
                        </Badge>
                      </SelectTrigger>
                      <SelectContent>
                        {ORDER_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select
                      value={o.courierScanned}
                      onValueChange={(v) => updateOrder(o.id, { courierScanned: v as "Yes" | "No" })}
                    >
                      <SelectTrigger size="sm" className="w-[80px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Yes">Yes</SelectItem>
                        <SelectItem value="No">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge variant="brand">{o.employeeName || "—"}</Badge>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" title="Edit" onClick={() => openEdit(o)}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="Delete" onClick={() => handleDelete(o)}>
                        <Trash2 className="size-4 text-danger-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={15} className="py-8 text-center text-muted-foreground">
                    No orders match these filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-lg">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>{editingId ? "Edit Order" : "Add Order"}</SheetTitle>
              <SheetDescription>{editingId ? "Update this order's details." : "Manually log a new order."}</SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-3">
                <p className="text-xs font-semibold tracking-wide text-surface-400 uppercase">Channel & Identity</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderSite">Site *</Label>
                    <Input id="orderSite" value={form.site} onChange={(e) => set("site", e.target.value)} placeholder="e.g. eBay" required />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderOrderId">Order ID *</Label>
                    <Input id="orderOrderId" value={form.orderId} onChange={(e) => set("orderId", e.target.value)} required />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderSku">SKU</Label>
                    <Input id="orderSku" value={form.sku} onChange={(e) => handleSkuChange(e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderProduct">Product</Label>
                    <Input id="orderProduct" value={form.product} onChange={(e) => set("product", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderDate">Date</Label>
                    <Input id="orderDate" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderEmployee">Employee</Label>
                    <Input id="orderEmployee" value={form.employeeName} onChange={(e) => set("employeeName", e.target.value)} />
                  </div>
                  <div className="col-span-2 flex flex-col gap-1.5">
                    <Label htmlFor="orderStatus">Status</Label>
                    <Select value={form.status} onValueChange={(v) => set("status", v as OrderStatus)}>
                      <SelectTrigger id="orderStatus" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ORDER_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-surface-200 pt-5">
                <p className="text-xs font-semibold tracking-wide text-surface-400 uppercase">Costs & Pricing</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderQty">Quantity</Label>
                    <Input id="orderQty" type="number" min={1} value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderSellingPrice">Selling Price (£)</Label>
                    <Input id="orderSellingPrice" type="number" min={0} step="0.01" value={form.sellingPrice} onChange={(e) => set("sellingPrice", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderCostPrice">Cost Price (£)</Label>
                    <Input id="orderCostPrice" type="number" min={0} step="0.01" value={form.costPrice} onChange={(e) => set("costPrice", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderEbayFee">Platform Fee (£)</Label>
                    <Input id="orderEbayFee" type="number" min={0} step="0.01" value={form.ebayFee} onChange={(e) => set("ebayFee", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderAdFee">Ad Fee (£)</Label>
                    <Input id="orderAdFee" type="number" min={0} step="0.01" value={form.adFee} onChange={(e) => set("adFee", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderDeliveryCost">Delivery Cost (£)</Label>
                    <Input id="orderDeliveryCost" type="number" min={0} step="0.01" value={form.deliveryCost} onChange={(e) => set("deliveryCost", e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-surface-200 pt-5">
                <p className="text-xs font-semibold tracking-wide text-surface-400 uppercase">Logistics</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderTracking">Tracking Number</Label>
                    <Input id="orderTracking" value={form.trackingNo} onChange={(e) => set("trackingNo", e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="orderCourier">Courier Scanned</Label>
                    <Select value={form.courierScanned} onValueChange={(v) => set("courierScanned", v as "Yes" | "No")}>
                      <SelectTrigger id="orderCourier" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Yes">Yes</SelectItem>
                        <SelectItem value="No">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-surface-200 pt-5">
                <p className="text-xs font-semibold tracking-wide text-surface-400 uppercase">Notes</p>
                <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Enter order notes..." />
              </div>

              {formError && <p className="text-sm text-danger-600">{formError}</p>}
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : editingId ? "Save Changes" : "Add Order"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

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