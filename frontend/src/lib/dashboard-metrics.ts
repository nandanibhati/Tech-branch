import type { Device } from "@/types/device"
import type { SalesOrdersPoint } from "@/components/dashboard/sales-orders-chart"
import type { DonutSlice } from "@/components/dashboard/orders-donut"
import { isDwfOverdue } from "@/lib/dwf"
import { REVENUE_EXCLUDED_STATUSES, type Order } from "@/types/order"

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

// Where clicking a given alert should take you — shared between the notification bell
// dropdown (app-shell.tsx) and the full Alerts page.
export const ALERT_LINK: Record<string, string> = {
  "alert-dwf": "/data-wipe",
  "alert-qc": "/grading",
  "alert-stock": "/stock",
  "alert-icloud": "/stock",
  "alert-ebay": "/stock",
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// Real daily sales/order counts for the last 7 days, bucketed from the actual Sales &
// Orders log. Previously bucketed from devices instead (dev.status === "sold" && dev.dateSold
// === key) from before Sales & Orders existed as its own thing — that missed any device
// marked Sold without dateSold explicitly filled in (the quick status dropdown, bulk edit,
// anything other than the drawer's Sales tab never sets it), so the chart could sit flat at
// £0/0 for days that had real logged sales. Orders always carry a date and revenue, so
// they're the reliable source now — same statuses excluded as everywhere else that sums
// order revenue (Sales & Orders' own totals, reports).
export function computeWeeklySalesOrders(orders: Order[], today: Date = new Date()): SalesOrdersPoint[] {
  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - (6 - i))
    const key = dateKey(d)
    const ordersThatDay = orders.filter((o) => o.date === key && !REVENUE_EXCLUDED_STATUSES.includes(o.status))
    return {
      label: `${DAY_LABELS[d.getDay()]} ${d.getDate()}`,
      date: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      sales: ordersThatDay.reduce((sum, o) => sum + o.revenue, 0),
      orders: ordersThatDay.length,
    }
  })
}

const CHANNEL_COLORS: Record<string, string> = {
  eBay: "#7fa0d6",
  "Back Market": "#e6ae7b",
  "Facebook Marketplace": "#7fb088",
  "Trade Shopkeeper": "#e0ad63",
  "Private Customer": "#a684c4",
}

export function computeOrdersByChannel(devices: Device[]): DonutSlice[] {
  const counts = new Map<string, number>()
  for (const d of devices) {
    if (d.status !== "sold") continue
    // A sold device with no channel recorded still counts as a sale — group it under
    // "Unspecified" instead of silently dropping it, so this total always matches the
    // real number of sold devices instead of quietly undercounting whenever that one
    // field wasn't filled in.
    const channel = d.soldTo || "Unspecified"
    counts.set(channel, (counts.get(channel) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, color: CHANNEL_COLORS[label] ?? "#8b899f" }))
}

export interface EbayOrderRow {
  orderId: string
  buyer: string
  amount: number
  status: "Paid" | "Delivered" | "Cancelled"
}

export function computeRecentEbayOrders(devices: Device[]): EbayOrderRow[] {
  return devices
    .filter((d) => d.soldTo === "eBay" && d.salePrice)
    .sort((a, b) => (b.dateSold ?? "").localeCompare(a.dateSold ?? ""))
    .slice(0, 5)
    .map((d) => ({
      orderId: d.ebayListingId ?? `EBY-${d.sku}`,
      // No dedicated eBay-buyer field exists — fall back to the customer name entered
      // at sale time (same field used for private sales) rather than inventing one.
      buyer: d.customerName?.trim() || "—",
      amount: d.salePrice!,
      status: d.returnDetails ? "Cancelled" : d.trackingNumber ? "Delivered" : "Paid",
    }))
}

export interface LowStockRow {
  productName: string
  stock: number
  status: "Critical" | "Low"
}

export function computeLowStockItems(devices: Device[], threshold: number): LowStockRow[] {
  const available = devices.filter((d) => !["sold", "returned", "parts_only"].includes(d.status))
  const groups = new Map<string, number>()
  for (const d of available) {
    const key = `${d.manufacturer} ${d.model}`
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  return [...groups.entries()]
    .filter(([, count]) => count <= threshold)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 5)
    .map(([productName, count]) => ({
      productName,
      stock: count,
      status: count <= 1 ? "Critical" : "Low",
    }))
}

export interface AlertRow {
  id: string
  icon: "warning" | "info" | "success"
  title: string
  subtitle: string
}

export function computeRecentAlerts(
  devices: Device[],
  lowStockItems: LowStockRow[],
  recentEbayOrders: EbayOrderRow[],
  notify: { lowStock: boolean; qcFailures: boolean; icloudLocked: boolean; dwfOverdue: boolean }
): AlertRow[] {
  const lockedCount = devices.filter((d) => d.icloudStatus === "LOCKED").length
  const qcFailedCount = devices.filter((d) => d.status === "qc_failed").length
  const criticalStock = lowStockItems.filter((r) => r.status === "Critical").length
  const dwfOverdueCount = devices.filter(isDwfOverdue).length

  const alerts: AlertRow[] = []

  if (notify.dwfOverdue && dwfOverdueCount > 0) {
    alerts.push({
      id: "alert-dwf",
      icon: "warning",
      title: `${dwfOverdueCount} device${dwfOverdueCount === 1 ? "" : "s"} overdue for data wipe`,
      subtitle: "Past their DWF deadline — see Data Wipe",
    })
  }

  if (notify.lowStock) {
    alerts.push({
      id: "alert-stock",
      icon: "warning",
      title: criticalStock > 0 ? `Low stock on ${criticalStock} model${criticalStock === 1 ? "" : "s"}` : "Stock levels healthy",
      subtitle: lowStockItems[0] ? `${lowStockItems[0].productName} — ${lowStockItems[0].stock} left` : "No critical items",
    })
  }

  alerts.push({
    id: "alert-ebay",
    icon: "info",
    title: recentEbayOrders[0] ? `eBay order ${recentEbayOrders[0].orderId}` : "No recent eBay orders",
    subtitle: recentEbayOrders[0]?.status ?? "—",
  })

  if (notify.icloudLocked) {
    alerts.push({
      id: "alert-icloud",
      icon: "warning",
      title: `${lockedCount} device${lockedCount === 1 ? "" : "s"} iCloud locked`,
      subtitle: "Blocked from listing until unlocked",
    })
  }

  if (notify.qcFailures) {
    alerts.push({
      id: "alert-qc",
      icon: qcFailedCount > 0 ? "warning" : "success",
      title: qcFailedCount > 0 ? `${qcFailedCount} device${qcFailedCount === 1 ? "" : "s"} failed QC` : "All QC checks passing",
      subtitle: qcFailedCount > 0 ? "Returned to repair queue" : "No action needed",
    })
  }

  return alerts
}
