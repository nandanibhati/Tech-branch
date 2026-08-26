"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Download, Info, Settings2, ShieldAlert, ShoppingBag, ShoppingCart } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SalesOrdersChart } from "@/components/dashboard/sales-orders-chart"
import { ALERT_ICON, CardHeader, CardShell, STATUS_BADGE } from "@/components/dashboard/dashboard-ui"
import { OrdersDonut } from "@/components/dashboard/orders-donut"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { TileManagerSheet } from "@/components/stock/tile-manager"
import { formatGBP } from "@/lib/format"
import { useDeviceStore } from "@/lib/device-store"
import { useOrderStore } from "@/lib/order-store"
import { TILE_ICONS } from "@/lib/tile-icons"
import { loadTileConfigs, saveTileConfigs } from "@/lib/tile-store"
import { useDashboardData } from "@/lib/use-dashboard-data"
import { computeWeeklySalesOrders } from "@/lib/dashboard-metrics"
import { NAV_STATE_KEYS, pushNavState } from "@/lib/nav-state"
import {
  computeTileValue,
  DASHBOARD_DEFAULT_TILE_CONFIGS,
  formatTileValue,
  tileMetricToFilters,
  type TileConfig,
} from "@/types/tiles"

const DASHBOARD_TILES_STORAGE_KEY = "techbranch:dashboard-stat-tiles"

export function DashboardPage() {
  const router = useRouter()
  const { devices } = useDeviceStore()
  const { orders } = useOrderStore()
  const {
    brandSlices,
    gradeSlices,
    ordersByChannel,
    recentEbayOrders,
    lowStockItems,
    recentPurchaseOrders,
    recentAlerts,
  } = useDashboardData()
  // Starts from the defaults (matching the server-rendered output), then syncs the
  // real saved config in an effect once we're running in the browser.
  const [tileConfigs, setTileConfigs] = useState<TileConfig[]>(DASHBOARD_DEFAULT_TILE_CONFIGS)
  const [tileManagerOpen, setTileManagerOpen] = useState(false)

  useEffect(() => {
    setTileConfigs(loadTileConfigs(DASHBOARD_TILES_STORAGE_KEY, DASHBOARD_DEFAULT_TILE_CONFIGS))
  }, [])

  // Persists directly on change rather than via a `useEffect` keyed on `tileConfigs` —
  // that effect would also fire on the mount sync above with the stale default closure,
  // overwriting the just-loaded saved config (a mount effect + a persist effect keyed on
  // the same state race each other otherwise — see git history on this file for details).
  const handleTileConfigsChange = useCallback((next: TileConfig[]) => {
    setTileConfigs(next)
    saveTileConfigs(DASHBOARD_TILES_STORAGE_KEY, next)
  }, [])

  const weeklySalesOrders = useMemo(() => computeWeeklySalesOrders(orders), [orders])

  const tiles: StatTileData[] = useMemo(
    () =>
      tileConfigs.map((t) => {
        const tileFilters = tileMetricToFilters(t.metric)
        return {
          label: t.label,
          value: formatTileValue(t.metric, computeTileValue(devices, t.metric)),
          icon: TILE_ICONS[t.icon],
          tone: t.tone,
          onClick: tileFilters
            ? () => {
                pushNavState(NAV_STATE_KEYS.presetFilters, tileFilters)
                router.push("/stock")
              }
            : undefined,
        }
      }),
    [tileConfigs, devices, router]
  )

  return (
    <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Welcome back, Admin! 👋</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Here's what's happening with Tech Branch this week.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" className="flex-1 sm:flex-none" onClick={() => setTileManagerOpen(true)}>
              <Settings2 className="size-4" /> Customize Tiles
            </Button>
            <Button size="sm" className="flex-1 sm:flex-none" onClick={() => router.push("/reports")}>
              <Download className="size-4" /> Export Report
            </Button>
          </div>
        </div>

        <StatTileRow tiles={tiles} columns={5} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <CardShell className="xl:col-span-5">
            <CardHeader title="Sales & Orders Overview" viewAllHref="/sales-orders" />
            <SalesOrdersChart data={weeklySalesOrders} />
          </CardShell>

          <CardShell className="xl:col-span-4">
            <CardHeader title="Orders by Channel" viewAllHref="/sales-orders" />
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
              <OrdersDonut slices={brandSlices} centerLabel="Devices" legendValue="count" />
            ) : (
              <p className="text-sm text-muted-foreground">No devices in stock yet.</p>
            )}
          </CardShell>

          <CardShell>
            <h3 className="mb-3 text-sm font-semibold text-surface-900">Grade Distribution</h3>
            {gradeSlices.length ? (
              <OrdersDonut slices={gradeSlices} centerLabel="Devices" legendValue="count" />
            ) : (
              <p className="text-sm text-muted-foreground">No devices in stock yet.</p>
            )}
          </CardShell>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <CardShell>
            <CardHeader title="Recent eBay Orders" icon={<ShoppingBag className="size-4 text-info-600" />} viewAllHref="/sales-orders" />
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
            <CardHeader title="Low Stock Items" icon={<ShieldAlert className="size-4 text-warning-600" />} viewAllHref="/stock" />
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
                  <tr key={r.productName} className="border-t border-surface-100">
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
            <CardHeader title="Recent Purchase Orders" icon={<ShoppingCart className="size-4 text-success-600" />} viewAllHref="/purchase" />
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
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0 border-0 bg-white text-brand-700 hover:bg-white/90"
            onClick={() => router.push("/reports")}
          >
            View Detailed Analytics <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>

      <TileManagerSheet
        open={tileManagerOpen}
        onOpenChange={setTileManagerOpen}
        tiles={tileConfigs}
        onChange={handleTileConfigsChange}
        devices={devices}
      />
    </div>
  )
}
