"use client"

import { useRouter } from "next/navigation"
import { Boxes, PackageCheck, ShieldAlert, ShoppingBag, ShoppingCart, Wrench } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ALERT_ICON, CardHeader, CardShell, STATUS_BADGE } from "@/components/dashboard/dashboard-ui"
import { OrdersDonut } from "@/components/dashboard/orders-donut"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { useDashboardData } from "@/lib/use-dashboard-data"
import { NAV_STATE_KEYS, pushNavState } from "@/lib/nav-state"
import { EMPTY_FILTERS, type StockFilters } from "@/types/filters"
import type { Device } from "@/types/device"
import { computeTileValue, tileMetricToFilters } from "@/types/tiles"

// A deliberately smaller set than the Admin dashboard's customizable tiles — no cost
// figures, and not user-editable, since Employees shouldn't see financial metrics.
function employeeTiles(devices: Device[], goToStock: (filters: Partial<StockFilters>) => void): StatTileData[] {
  return [
    {
      label: "Devices in Stock",
      value: String(computeTileValue(devices, { type: "inStock" })),
      icon: Boxes,
      tone: "blue",
      onClick: () => goToStock(tileMetricToFilters({ type: "inStock" }) ?? EMPTY_FILTERS),
    },
    {
      label: "Internal Repair",
      value: String(devices.filter((d) => d.status === "in_repair").length),
      icon: Wrench,
      tone: "purple",
      onClick: () => goToStock({ status: ["in_repair"] }),
    },
    {
      label: "Sold",
      value: String(devices.filter((d) => d.status === "sold").length),
      icon: PackageCheck,
      tone: "green",
      onClick: () => goToStock({ status: ["sold"] }),
    },
    {
      label: "eBay Orders",
      value: String(devices.filter((d) => d.soldTo === "eBay").length),
      icon: ShoppingBag,
      tone: "cyan",
      onClick: () => goToStock({ soldTo: ["eBay"] }),
    },
  ]
}

export function EmployeeDashboardPage() {
  const router = useRouter()
  const {
    devices,
    brandSlices,
    gradeSlices,
    ordersByChannel,
    recentEbayOrders,
    lowStockItems,
    recentPurchaseOrders,
    recentAlerts,
  } = useDashboardData()
  const goToStock = (filters: Partial<StockFilters>) => {
    pushNavState(NAV_STATE_KEYS.presetFilters, filters)
    router.push("/stock")
  }
  const tiles = employeeTiles(devices, goToStock)

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Welcome back! 👋</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Here's what's happening with Tech Branch this week.</p>
        </div>

        <StatTileRow tiles={tiles} columns={4} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <CardShell className="xl:col-span-5">
            <CardHeader title="Orders by Channel" />
            <OrdersDonut slices={ordersByChannel} centerLabel="Total Sold" />
          </CardShell>

          <CardShell className="xl:col-span-7">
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
            <CardHeader title="Recent eBay Orders" icon={<ShoppingBag className="size-4 text-info-600" />} />
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-[10.5px] tracking-wide text-surface-400 uppercase">
                  <th className="pb-2 font-medium">Buyer</th>
                  <th className="pb-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentEbayOrders.map((o) => (
                  <tr key={o.orderId} className="border-t border-surface-100">
                    <td className="py-2 text-surface-700">{o.buyer}</td>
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
            <CardHeader title="Recent Purchase Orders" icon={<ShoppingCart className="size-4 text-success-600" />} />
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-[10.5px] tracking-wide text-surface-400 uppercase">
                  <th className="pb-2 font-medium">Supplier</th>
                  <th className="pb-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPurchaseOrders.map((po) => (
                  <tr key={po.poId} className="border-t border-surface-100">
                    <td className="max-w-32 truncate py-2 text-surface-700">{po.supplier}</td>
                    <td className="py-2 text-right">
                      <Badge variant={STATUS_BADGE[po.status] ?? "default"}>{po.status}</Badge>
                    </td>
                  </tr>
                ))}
                {recentPurchaseOrders.length === 0 && (
                  <tr>
                    <td colSpan={2} className="py-4 text-center text-muted-foreground">
                      No purchase orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardShell>
        </div>
      </div>
    </ScrollArea>
  )
}