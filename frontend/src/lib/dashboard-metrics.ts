import { SUPPLIER_NAMES } from "@/data/mock-devices"
import type { Device } from "@/types/device"
import type { SalesOrdersPoint } from "@/components/dashboard/sales-orders-chart"
import type { DonutSlice } from "@/components/dashboard/orders-donut"

// Deterministic PRNG — the weekly sales/orders trend has no backend equivalent
// yet (there's no orders history endpoint), so it stays synthetic for now.
function mulberry32(seed: number) {
  let a = seed
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20260805 + 7)
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min

const TODAY = new Date("2026-08-05T00:00:00Z")
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

function dateNDaysAgo(n: number) {
  const d = new Date(TODAY)
  d.setDate(d.getDate() - n)
  return d
}

export const WEEKLY_SALES_ORDERS: SalesOrdersPoint[] = Array.from({ length: 7 }).map((_, i) => {
  const d = dateNDaysAgo(6 - i)
  const weekday = d.getUTCDay()
  const weekendDip = weekday === 0 || weekday === 6 ? 0.7 : 1
  const sales = Math.round(int(3200, 9800) * weekendDip)
  const orders = Math.round(int(12, 32) * weekendDip)
  return {
    label: `${DAY_LABELS[(weekday + 6) % 7]} ${d.getUTCDate()}`,
    date: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
    sales,
    orders,
  }
})

const CHANNEL_COLORS: Record<string, string> = {
  eBay: "#2a78d6",
  "Back Market": "#eb6834",
  "Facebook Marketplace": "#1baf7a",
  "Trade Shopkeeper": "#eda100",
  "Private Customer": "#4a3aa7",
}

export function computeOrdersByChannel(devices: Device[]): DonutSlice[] {
  const counts = new Map<string, number>()
  for (const d of devices) {
    if (d.status !== "sold" || !d.soldTo) continue
    counts.set(d.soldTo, (counts.get(d.soldTo) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, color: CHANNEL_COLORS[label] ?? "#8b899f" }))
}

const BUYER_HANDLES = [
  "j_doe123",
  "mobilefan88",
  "traderdan",
  "priya.retail",
  "callum_r",
  "ukphonebuyer",
  "shopkeeper_mo",
  "retro_deals",
]

export interface EbayOrderRow {
  orderId: string
  buyer: string
  amount: number
  status: "Payment Pending" | "Paid" | "Shipped" | "Delivered" | "Cancelled"
}

export function computeRecentEbayOrders(devices: Device[]): EbayOrderRow[] {
  return devices
    .filter((d) => d.soldTo === "eBay" && d.salePrice)
    .sort((a, b) => (b.dateSold ?? "").localeCompare(a.dateSold ?? ""))
    .slice(0, 5)
    .map((d, i) => ({
      orderId: d.ebayListingId ?? `EBY-${d.sku}`,
      buyer: BUYER_HANDLES[i % BUYER_HANDLES.length],
      amount: d.salePrice!,
      status: d.trackingNumber ? "Delivered" : d.returnDetails ? "Cancelled" : i === 0 ? "Payment Pending" : "Shipped",
    }))
}

export interface LowStockRow {
  sku: string
  productName: string
  stock: number
  status: "Critical" | "Low"
}

export function computeLowStockItems(devices: Device[]): LowStockRow[] {
  const available = devices.filter((d) => !["sold", "returned", "parts_only"].includes(d.status))
  const groups = new Map<string, number>()
  for (const d of available) {
    const key = `${d.manufacturer} ${d.model}`
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  return [...groups.entries()]
    .filter(([, count]) => count <= 3)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 5)
    .map(([productName, count], i) => ({
      sku: `SKU${1000 + i}`,
      productName,
      stock: count,
      status: count <= 1 ? "Critical" : "Low",
    }))
}

export interface PurchaseOrderRow {
  poId: string
  supplier: string
  amount: number
  status: "Received" | "In Transit" | "Pending"
}

export function computeRecentPurchaseOrders(devices: Device[]): PurchaseOrderRow[] {
  const batches = new Map<string, { total: number; suppliers: Record<string, number>; statuses: Set<string> }>()
  for (const d of devices) {
    const entry = batches.get(d.batchNo) ?? { total: 0, suppliers: {}, statuses: new Set() }
    entry.total += d.purchasePrice + d.additionalCost
    entry.suppliers[d.supplier] = (entry.suppliers[d.supplier] ?? 0) + 1
    entry.statuses.add(d.status)
    batches.set(d.batchNo, entry)
  }
  return [...batches.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 5)
    .map(([batchNo, entry]) => {
      const topSupplier = Object.entries(entry.suppliers).sort((a, b) => b[1] - a[1])[0]?.[0] ?? SUPPLIER_NAMES[0]
      const allIntake = [...entry.statuses].every((s) => s === "intake" || s === "testing")
      const anyIntake = [...entry.statuses].some((s) => s === "intake")
      return {
        poId: `PO${batchNo}`,
        supplier: topSupplier,
        amount: Math.round(entry.total),
        status: allIntake ? "Pending" : anyIntake ? "In Transit" : "Received",
      }
    })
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
  recentEbayOrders: EbayOrderRow[]
): AlertRow[] {
  const lockedCount = devices.filter((d) => d.icloudStatus === "LOCKED").length
  const qcFailedCount = devices.filter((d) => d.status === "qc_failed").length
  const criticalStock = lowStockItems.filter((r) => r.status === "Critical").length

  return [
    {
      id: "alert-stock",
      icon: "warning",
      title: criticalStock > 0 ? `Low stock on ${criticalStock} model${criticalStock === 1 ? "" : "s"}` : "Stock levels healthy",
      subtitle: lowStockItems[0] ? `${lowStockItems[0].productName} — ${lowStockItems[0].stock} left` : "No critical items",
    },
    {
      id: "alert-ebay",
      icon: "info",
      title: recentEbayOrders[0] ? `eBay order ${recentEbayOrders[0].orderId}` : "No recent eBay orders",
      subtitle: recentEbayOrders[0]?.status ?? "—",
    },
    {
      id: "alert-icloud",
      icon: "warning",
      title: `${lockedCount} device${lockedCount === 1 ? "" : "s"} iCloud locked`,
      subtitle: "Blocked from listing until unlocked",
    },
    {
      id: "alert-qc",
      icon: qcFailedCount > 0 ? "warning" : "success",
      title: qcFailedCount > 0 ? `${qcFailedCount} device${qcFailedCount === 1 ? "" : "s"} failed QC` : "All QC checks passing",
      subtitle: qcFailedCount > 0 ? "Returned to repair queue" : "No action needed",
    },
  ]
}
