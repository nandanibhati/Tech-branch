import type { Device } from "@/types/device"
import { REVENUE_EXCLUDED_STATUSES, type Order } from "@/types/order"

export interface DateRange {
  from?: string
  to?: string
}

function inRange(date: string | undefined, range: DateRange): boolean {
  // With no date filter applied, a sold device with no recorded sale date should still
  // count (it's a real sale, just missing a field) — it only needs to be excluded once
  // there's an actual range to fall outside of, since then there's no way to confirm it
  // belongs in it.
  if (!range.from && !range.to) return true
  if (!date) return false
  if (range.from && date < range.from) return false
  if (range.to && date > range.to) return false
  return true
}

const NOT_IN_STOCK = new Set<Device["status"]>(["sold", "returned", "parts_only"])

// --- Sales & Revenue -------------------------------------------------------

export interface ChannelBreakdown {
  channel: string
  units: number
  revenue: number
}

export interface SalesReport {
  totalRevenue: number
  unitsSold: number
  avgSalePrice: number
  byChannel: ChannelBreakdown[]
  rows: { sku: string; date: string; model: string; channel: string; price: number }[]
}

// Sourced from the Orders ledger, not `devices` — the same fix dashboard-metrics.ts's
// computeWeeklySalesOrders already made (see its comment) for the same reason: a device can
// be marked Sold without dateSold ever being filled in (quick status dropdown, bulk edit),
// which silently dropped it from a device-based report, and an order not tied 1:1 to a
// device's current status/salePrice (a correction, a parts/trade-in sale) was invisible here
// while still counting on the Sales & Orders page itself — so the two "revenue" totals could
// legitimately disagree for the same underlying data. Orders are the one ledger every other
// revenue number in the app already reads from; this makes Reports agree with it.
export function computeSalesReport(orders: Order[], range: DateRange): SalesReport {
  const counted = orders.filter((o) => !REVENUE_EXCLUDED_STATUSES.includes(o.status) && inRange(o.date, range))

  const channelTotals = new Map<string, ChannelBreakdown>()
  for (const o of counted) {
    const channel = o.site || "Unspecified"
    const entry = channelTotals.get(channel) ?? { channel, units: 0, revenue: 0 }
    entry.units += o.quantity || 1
    entry.revenue += o.revenue
    channelTotals.set(channel, entry)
  }

  const totalRevenue = counted.reduce((sum, o) => sum + o.revenue, 0)
  const unitsSold = counted.reduce((sum, o) => sum + (o.quantity || 1), 0)

  return {
    totalRevenue,
    unitsSold,
    avgSalePrice: unitsSold ? totalRevenue / unitsSold : 0,
    byChannel: [...channelTotals.values()].sort((a, b) => b.revenue - a.revenue),
    rows: counted
      .slice()
      .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
      .map((o) => ({
        sku: o.sku ?? "",
        date: o.date ?? "",
        model: o.product ?? "",
        channel: o.site || "Unspecified",
        price: o.sellingPrice,
      })),
  }
}

// --- Inventory Summary -------------------------------------------------------

export interface CountBreakdown {
  label: string
  count: number
}

export interface InventorySummary {
  totalUnits: number
  totalValue: number
  avgBatteryHealth: number
  byStatus: CountBreakdown[]
  byManufacturer: CountBreakdown[]
  byGrade: CountBreakdown[]
  agingRows: { id: string; sku: string; model: string; purchaseDate: string; daysInStock: number; status: string }[]
}

function daysBetween(from: string, to: Date): number {
  const start = new Date(from)
  if (Number.isNaN(start.getTime())) return 0
  return Math.max(0, Math.round((to.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)))
}

export function computeInventorySummary(devices: Device[], today = new Date()): InventorySummary {
  const inStock = devices.filter((d) => !NOT_IN_STOCK.has(d.status))

  const byStatus = new Map<string, number>()
  const byManufacturer = new Map<string, number>()
  const byGrade = new Map<string, number>()
  let totalValue = 0
  let totalBattery = 0
  let testedBatteryCount = 0

  for (const d of inStock) {
    byStatus.set(d.status, (byStatus.get(d.status) ?? 0) + 1)
    byManufacturer.set(d.manufacturer, (byManufacturer.get(d.manufacturer) ?? 0) + 1)
    byGrade.set(d.grade.screen, (byGrade.get(d.grade.screen) ?? 0) + 1)
    totalValue += d.purchasePrice + d.additionalCost
    if (d.batteryHealth !== undefined) {
      totalBattery += d.batteryHealth
      testedBatteryCount++
    }
  }

  const toBreakdown = (m: Map<string, number>): CountBreakdown[] =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }))

  return {
    totalUnits: inStock.length,
    totalValue,
    avgBatteryHealth: testedBatteryCount ? totalBattery / testedBatteryCount : 0,
    byStatus: toBreakdown(byStatus),
    byManufacturer: toBreakdown(byManufacturer),
    byGrade: toBreakdown(byGrade),
    agingRows: inStock
      .slice()
      .sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate))
      .slice(0, 10)
      .map((d) => ({
        id: d.id,
        sku: d.sku,
        model: `${d.manufacturer} ${d.model}`,
        purchaseDate: d.purchaseDate,
        daysInStock: daysBetween(d.purchaseDate, today),
        status: d.status,
      })),
  }
}

// --- Profit & Loss -------------------------------------------------------

export interface ProfitLossReport {
  totalRevenue: number
  totalCost: number
  totalProfit: number
  marginPct: number
  rows: { sku: string; model: string; dateSold: string; revenue: number; cost: number; profit: number }[]
}

// Sourced from the Orders ledger for the same reason as computeSalesReport above — revenue,
// cost and profit here are the exact figures already shown and saved on the Sales & Orders
// page itself (revenue/profit/margin are computed and stored there on every add/edit), so
// this can't drift from what that page's own totals show for the same orders.
export function computeProfitLoss(orders: Order[], range: DateRange): ProfitLossReport {
  const counted = orders.filter((o) => !REVENUE_EXCLUDED_STATUSES.includes(o.status) && inRange(o.date, range))

  const rows = counted
    .map((o) => ({
      sku: o.sku ?? "",
      model: o.product ?? "",
      dateSold: o.date ?? "",
      revenue: o.revenue,
      cost: o.revenue - o.profit,
      profit: o.profit,
    }))
    .sort((a, b) => b.profit - a.profit)

  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0)
  const totalCost = rows.reduce((s, r) => s + r.cost, 0)
  const totalProfit = totalRevenue - totalCost

  return {
    totalRevenue,
    totalCost,
    totalProfit,
    marginPct: totalRevenue ? (totalProfit / totalRevenue) * 100 : 0,
    rows,
  }
}

// --- Repair / Technician Performance -------------------------------------------------------

export interface TechnicianRow {
  technician: string
  devicesHandled: number
  avgRepairCost: number
  qcPass: number
  qcFail: number
  qcPassRate: number
}

export function computeRepairPerformance(devices: Device[]): TechnicianRow[] {
  const byTech = new Map<string, Device[]>()
  for (const d of devices) {
    if (!d.assignedTechnician) continue
    const list = byTech.get(d.assignedTechnician) ?? []
    list.push(d)
    byTech.set(d.assignedTechnician, list)
  }

  return [...byTech.entries()]
    .map(([technician, list]) => {
      const totalRepairCost = list.reduce((s, d) => s + d.repairPartsCost + d.repairLabourCost, 0)
      const qcPass = list.filter((d) => d.qcResult === "Pass").length
      const qcFail = list.filter((d) => d.qcResult === "Fail").length
      const resolved = qcPass + qcFail
      return {
        technician,
        devicesHandled: list.length,
        avgRepairCost: list.length ? totalRepairCost / list.length : 0,
        qcPass,
        qcFail,
        qcPassRate: resolved ? (qcPass / resolved) * 100 : 0,
      }
    })
    .sort((a, b) => b.devicesHandled - a.devicesHandled)
}
