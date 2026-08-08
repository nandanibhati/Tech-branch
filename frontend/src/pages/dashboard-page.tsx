import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Info,
  Settings2,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SalesOrdersChart } from "@/components/dashboard/sales-orders-chart"
import { OrdersDonut, type DonutSlice } from "@/components/dashboard/orders-donut"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { TileManagerSheet } from "@/components/stock/tile-manager"
import { formatGBP } from "@/lib/format"
import { useDeviceStore } from "@/lib/device-store"
import { usePurchaseOrderStore } from "@/lib/purchase-order-store"
import { useSettingsStore } from "@/lib/settings-store"
import { TILE_ICONS } from "@/lib/tile-icons"
import { loadTileConfigs, saveTileConfigs } from "@/lib/tile-store"
import {
  computeLowStockItems,
  computeOrdersByChannel,
  computeRecentAlerts,
  computeRecentEbayOrders,
  WEEKLY_SALES_ORDERS,
} from "@/lib/dashboard-metrics"
import { PURCHASE_ORDER_STATUS_META } from "@/types/purchase-order"
import { computeTileValue, DASHBOARD_DEFAULT_TILE_CONFIGS, formatTileValue, type TileConfig } from "@/types/tiles"
import type { GradeLetter } from "@/types/device"

const DASHBOARD_TILES_STORAGE_KEY = "techbranch:dashboard-stat-tiles"

// Same fixed categorical order already used for Orders by Channel, reused for Brand Distribution.
const CATEGORY_COLORS = ["#7fa0d6", "#e6ae7b", "#7fb088", "#e0ad63", "#a684c4"]
const FALLBACK_COLOR = "#8b899f"
const GRADE_COLORS: Record<GradeLetter, string> = {
  A: "#7fb088",
  B: "#7fa0d6",
  C: "#e0ad63",
  D: "#d98f8f",
  E: "#8c7f88",
}

const STATUS_BADGE: Record<string, "success" | "warning" | "info" | "danger" | "default"> = {
  Paid: "success",
  Delivered: "success",
  Received: "success",
  Shipped: "info",
  "In Transit": "info",
  Pending: "warning",
  "Payment Pending": "warning",
  Low: "warning",
  Cancelled: "danger",
  Critical: "danger",
}

function CardShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-surface-200 bg-card p-4 shadow-soft ${className ?? ""}`}>{children}</div>
  )
}

function CardHeader({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-surface-900">
        {icon}
        {title}
      </h3>
      <button type="button" className="flex items-center gap-0.5 text-xs font-medium text-brand-600 hover:text-brand-700">
        View All <ArrowRight className="size-3" />
      </button>
    </div>
  )
}

const ALERT_ICON = {
  warning: <AlertTriangle className="size-4 text-warning-600" />,
  info: <ShoppingBag className="size-4 text-info-600" />,
  success: <CheckCircle2 className="size-4 text-success-600" />,
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { devices } = useDeviceStore()
  const { purchaseOrders } = usePurchaseOrderStore()
  const { settings } = useSettingsStore()
  const [tileConfigs, setTileConfigs] = useState<TileConfig[]>(() =>
    loadTileConfigs(DASHBOARD_TILES_STORAGE_KEY, DASHBOARD_DEFAULT_TILE_CONFIGS)
  )
  const [tileManagerOpen, setTileManagerOpen] = useState(false)

  useEffect(() => {
    saveTileConfigs(DASHBOARD_TILES_STORAGE_KEY, tileConfigs)
  }, [tileConfigs])

  const tiles: StatTileData[] = useMemo(
    () =>
      tileConfigs.map((t) => ({
        label: t.label,
        value: formatTileValue(t.metric, computeTileValue(devices, t.metric)),
        icon: TILE_ICONS[t.icon],
        tone: t.tone,
      })),
    [tileConfigs, devices]
  )

  const brandSlices: DonutSlice[] = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of devices) counts.set(d.manufacturer, (counts.get(d.manufacturer) ?? 0) + 1)
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], i) => ({ label, value, color: CATEGORY_COLORS[i] ?? FALLBACK_COLOR }))
  }, [devices])

  const gradeSlices: DonutSlice[] = useMemo(() => {
    const counts = new Map<GradeLetter, number>()
    for (const d of devices) counts.set(d.grade.screen, (counts.get(d.grade.screen) ?? 0) + 1)
    return (["A", "B", "C", "D", "E"] as GradeLetter[])
      .filter((g) => counts.has(g))
      .map((g) => ({ label: `Grade ${g}`, value: counts.get(g)!, color: GRADE_COLORS[g] }))
  }, [devices])

  const ordersByChannel = useMemo(() => computeOrdersByChannel(devices), [devices])
  const recentEbayOrders = useMemo(() => computeRecentEbayOrders(devices), [devices])
  const lowStockItems = useMemo(
    () => computeLowStockItems(devices, settings.lowStockThreshold),
    [devices, settings.lowStockThreshold]
  )
  const recentPurchaseOrders = useMemo(
    () =>
      purchaseOrders
        .slice()
        .sort((a, b) => b.orderDate.localeCompare(a.orderDate))
        .slice(0, 5)
        .map((po) => ({
          poId: po.poNumber,
          supplier: po.supplier,
          amount: po.expectedCost,
          status: PURCHASE_ORDER_STATUS_META[po.status].label,
        })),
    [purchaseOrders]
  )
  const recentAlerts = useMemo(
    () =>
      computeRecentAlerts(devices, lowStockItems, recentEbayOrders, {
        lowStock: settings.notifyLowStock,
        qcFailures: settings.notifyQcFailures,
        icloudLocked: settings.notifyIcloudLocked,
        dwfOverdue: settings.notifyDwfOverdue,
      }),
    [
      devices,
      lowStockItems,
      recentEbayOrders,
      settings.notifyLowStock,
      settings.notifyQcFailures,
      settings.notifyIcloudLocked,
      settings.notifyDwfOverdue,
    ]
  )

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Welcome back, Admin! 👋</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Here's what's happening with Tech Branch this week.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setTileManagerOpen(true)}>
              <Settings2 className="size-4" /> Customize Tiles
            </Button>
            <Button size="sm" onClick={() => navigate("/reports")}>
              <Download className="size-4" /> Export Report
            </Button>
          </div>
        </div>

        <StatTileRow tiles={tiles} columns={5} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <CardShell className="xl:col-span-5">
            <CardHeader title="Sales & Orders Overview" />
            <SalesOrdersChart data={WEEKLY_SALES_ORDERS} />
          </CardShell>

          <CardShell className="xl:col-span-4">
            <CardHeader title="Orders by Channel" />
            <OrdersDonut slices={ordersByChannel} centerLabel="Total Sold" />
          </CardShell>

          <CardShell className="xl:col-span-3">
            <CardHeader title="Recent Alerts" />
            <div className="flex flex-col gap-3">
              {recentAlerts.map((alert) => (
                <div key={alert.id} className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface-100">
                    {ALERT_ICON[alert.icon]}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-surface-800">{alert.title}</div>
                    <div className="truncate text-xs text-muted-foreground">{alert.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardShell>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CardShell>
            <h3 className="mb-3 text-sm font-semibold text-surface-900">Brand Distribution</h3>
            {brandSlices.length ? (
              <OrdersDonut slices={brandSlices} centerLabel="Devices" />
            ) : (
              <p className="text-sm text-muted-foreground">No devices in stock yet.</p>
            )}
          </CardShell>

          <CardShell>
            <h3 className="mb-3 text-sm font-semibold text-surface-900">Grade Distribution</h3>
            {gradeSlices.length ? (
              <OrdersDonut slices={gradeSlices} centerLabel="Devices" />
            ) : (
              <p className="text-sm text-muted-foreground">No devices in stock yet.</p>
            )}
          </CardShell>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <CardShell>
            <CardHeader title="Recent eBay Orders" icon={<ShoppingBag className="size-4 text-info-600" />} />
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-[10.5px] tracking-wide text-surface-400 uppercase">
                  <th className="pb-2 font-medium">Buyer</th>
                  <th className="pb-2 font-medium">Amount</th>
                  <th className="pb-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentEbayOrders.map((o) => (
                  <tr key={o.orderId} className="border-t border-surface-100">
                    <td className="py-2 text-surface-700">{o.buyer}</td>
                    <td className="py-2 tabular-nums text-surface-700">{formatGBP(o.amount)}</td>
                    <td className="py-2 text-right">
                      <Badge variant={STATUS_BADGE[o.status] ?? "default"}>{o.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardShell>

          <CardShell>
            <CardHeader title="Low Stock Items" icon={<ShieldAlert className="size-4 text-warning-600" />} />
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-[10.5px] tracking-wide text-surface-400 uppercase">
                  <th className="pb-2 font-medium">Model</th>
                  <th className="pb-2 font-medium">Stock</th>
                  <th className="pb-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {lowStockItems.map((r) => (
                  <tr key={r.sku} className="border-t border-surface-100">
                    <td className="max-w-40 truncate py-2 text-surface-700">{r.productName}</td>
                    <td className="py-2 tabular-nums text-surface-700">{r.stock}</td>
                    <td className="py-2 text-right">
                      <Badge variant={STATUS_BADGE[r.status] ?? "default"}>{r.status}</Badge>
                    </td>
                  </tr>
                ))}
                {lowStockItems.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-muted-foreground">
                      No low stock models right now.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardShell>

          <CardShell>
            <CardHeader title="Recent Purchase Orders" icon={<ShoppingCart className="size-4 text-success-600" />} />
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-[10.5px] tracking-wide text-surface-400 uppercase">
                  <th className="pb-2 font-medium">Supplier</th>
                  <th className="pb-2 font-medium">Amount</th>
                  <th className="pb-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPurchaseOrders.map((po) => (
                  <tr key={po.poId} className="border-t border-surface-100">
                    <td className="max-w-32 truncate py-2 text-surface-700">{po.supplier}</td>
                    <td className="py-2 tabular-nums text-surface-700">{formatGBP(po.amount)}</td>
                    <td className="py-2 text-right">
                      <Badge variant={STATUS_BADGE[po.status] ?? "default"}>{po.status}</Badge>
                    </td>
                  </tr>
                ))}
                {recentPurchaseOrders.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-muted-foreground">
                      No purchase orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardShell>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-brand-500 to-accent-blue-600 px-6 py-4 text-white shadow-medium">
          <div className="flex items-center gap-3">
            <Info className="size-5 shrink-0" />
            <div className="text-sm font-medium">Scale your business with Tech Branch — real-time eBay sync, smarter inventory control.</div>
          </div>
          <Button variant="secondary" size="sm" className="shrink-0 border-0 bg-white text-brand-700 hover:bg-white/90">
            View Detailed Analytics <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>

      <TileManagerSheet
        open={tileManagerOpen}
        onOpenChange={setTileManagerOpen}
        tiles={tileConfigs}
        onChange={setTileConfigs}
        devices={devices}
      />
    </ScrollArea>
  )
}
