"use client"

import { useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, PackagePlus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Toast, type ToastState } from "@/components/ui/toast"
import { PurchaseOrderStatusChip } from "@/components/purchase/purchase-order-badges"
import { GradeBadge, StatusChip } from "@/components/stock/device-badges"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import { NAV_STATE_KEYS, pushNavState } from "@/lib/nav-state"
import { usePurchaseOrderStore } from "@/lib/purchase-order-store"
import { formatDate, formatGBP } from "@/lib/format"
import { PURCHASE_ORDER_STATUS_META, type PurchaseOrderStatus } from "@/types/purchase-order"
import type { Device } from "@/types/device"

export function PurchaseDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id ?? ""
  const router = useRouter()
  const { purchaseOrders, updatePurchaseOrder } = usePurchaseOrderStore()
  const { devices, updateDevice } = useDeviceStore()
  const [toast, setToast] = useState<ToastState | null>(null)
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )

  const openDevice = (device: Device) => {
    setDrawerDeviceId(device.id)
    setDrawerOpen(true)
  }

  const handleUpdateDevice = async (deviceId: string, patch: Partial<Device>) => {
    try {
      await updateDevice(deviceId, patch)
      return true
    } catch (err) {
      console.error("Failed to update device:", err)
      return false
    }
  }

  const po = useMemo(() => purchaseOrders.find((p) => p.id === id), [purchaseOrders, id])
  const received = useMemo(() => devices.filter((d) => d.purchaseOrderId === id), [devices, id])
  const receivedCost = useMemo(
    () => received.reduce((sum, d) => sum + d.purchasePrice + d.additionalCost, 0),
    [received]
  )

  const handleStatusChange = async (status: PurchaseOrderStatus) => {
    if (!po) return
    try {
      await updatePurchaseOrder(po.id, {
        status,
        receivedDate: status === "received" ? new Date().toISOString().slice(0, 10) : po.receivedDate,
      })
    } catch (err) {
      setToast({ id: Date.now(), message: err instanceof Error ? err.message : "Failed to update status.", variant: "info" })
    }
  }

  const handleReceiveDevice = () => {
    if (!po) return
    pushNavState(NAV_STATE_KEYS.fromPurchaseOrder, { id: po.id, poNumber: po.poNumber, supplier: po.supplier })
    router.push("/stock/new")
  }

  if (!po) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6">
        <p className="text-sm text-muted-foreground">Purchase order not found.</p>
        <Button variant="secondary" onClick={() => router.push("/purchase")}>
          <ArrowLeft className="size-4" /> Back to Purchase Orders
        </Button>
      </div>
    )
  }

  const progressPct = po.expectedQuantity ? Math.min(100, (received.length / po.expectedQuantity) * 100) : 0

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-5 px-6 py-6">
        <button
          type="button"
          onClick={() => router.push("/purchase")}
          className="flex items-center gap-1 text-xs font-medium text-surface-500 hover:text-surface-700"
        >
          <ArrowLeft className="size-3.5" /> Back to Purchase Orders
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-surface-200 bg-card p-5 shadow-soft">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-surface-900">{po.poNumber}</h1>
              <PurchaseOrderStatusChip status={po.status} />
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{po.supplier}</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={po.status} onValueChange={(v) => handleStatusChange(v as PurchaseOrderStatus)}>
              <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PURCHASE_ORDER_STATUS_META).map(([value, meta]) => (
                  <SelectItem key={value} value={value}>{meta.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleReceiveDevice}>
              <PackagePlus className="size-4" /> Receive Device
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
            <div className="text-xs text-muted-foreground">Order Date</div>
            <div className="mt-1 text-sm font-medium text-surface-900">{formatDate(po.orderDate)}</div>
          </div>
          <div className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
            <div className="text-xs text-muted-foreground">Expected Date</div>
            <div className="mt-1 text-sm font-medium text-surface-900">{po.expectedDate ? formatDate(po.expectedDate) : "—"}</div>
          </div>
          <div className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
            <div className="text-xs text-muted-foreground">Expected Cost</div>
            <div className="mt-1 text-sm font-medium text-surface-900">{formatGBP(po.expectedCost)}</div>
          </div>
          <div className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
            <div className="text-xs text-muted-foreground">Actual Cost Received</div>
            <div className="mt-1 text-sm font-medium text-surface-900">{formatGBP(receivedCost)}</div>
          </div>
        </div>

        {po.notes && (
          <div className="rounded-xl border border-surface-200 bg-card p-4 text-sm text-surface-600 shadow-soft">
            {po.notes}
          </div>
        )}

        <div className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-surface-900">
              Received {received.length} of {po.expectedQuantity}
            </span>
            <span className="text-muted-foreground">{progressPct.toFixed(0)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-100">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-surface-200 bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>IMEI</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {received.map((d) => (
                <TableRow key={d.id} className="cursor-pointer" onClick={() => openDevice(d)}>
                  <TableCell>{d.sku}</TableCell>
                  <TableCell className="font-mono">{d.imei}</TableCell>
                  <TableCell>{d.manufacturer} {d.model}</TableCell>
                  <TableCell><GradeBadge grade={d.grade} /></TableCell>
                  <TableCell>{formatGBP(d.purchasePrice + d.additionalCost)}</TableCell>
                  <TableCell><StatusChip status={d.status} /></TableCell>
                </TableRow>
              ))}
              {received.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No devices received against this order yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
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
