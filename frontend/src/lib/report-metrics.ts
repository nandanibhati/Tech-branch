import type { Device } from "@/types/device"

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
  rows: { id: string; date: string; sku: string; model: string; channel: string; price: number }[]
}

export function computeSalesReport(devices: Device[], range: DateRange): SalesReport {
  const sold = devices.filter((d) => d.status === "sold" && d.salePrice !== undefined && inRange(d.dateSold, range))

  const channelTotals = new Map<string, ChannelBreakdown>()
  for (const d of sold) {
    const channel = d.soldTo ?? "Unspecified"
    const entry = channelTotals.get(channel) ?? { channel, units: 0, revenue: 0 }
    entry.units += 1
    entry.revenue += d.salePrice ?? 0
    channelTotals.set(channel, entry)
  }

  const totalRevenue = sold.reduce((sum, d) => sum + (d.salePrice ?? 0), 0)

  return {
    totalRevenue,
    unitsSold: sold.length,
    avgSalePrice: sold.length ? totalRevenue / sold.length : 0,
    byChannel: [...channelTotals.values()].sort((a, b) => b.revenue - a.revenue),
    rows: sold
      .slice()
      .sort((a, b) => (b.dateSold ?? "").localeCompare(a.dateSold ?? ""))
      .map((d) => ({
        id: d.id,
        date: d.dateSold ?? "",
        sku: d.sku,
        model: `${d.manufacturer} ${d.model}`,
        channel: d.soldTo ?? "Unspecified",
        price: d.salePrice ?? 0,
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
  rows: { id: string; sku: string; model: string; dateSold: string; revenue: number; cost: number; profit: number }[]
}

export function computeProfitLoss(devices: Device[], range: DateRange): ProfitLossReport {
  const sold = devices.filter((d) => d.status === "sold" && d.salePrice !== undefined && inRange(d.dateSold, range))

  const rows = sold
    .map((d) => {
      // additionalCost already folds in repair cost (device-drawer.tsx keeps it in sync on
      // every repair save) — adding repairPartsCost/repairLabourCost again here would
      // double-count it.
      const cost = d.purchasePrice + d.additionalCost
      const revenue = d.salePrice ?? 0
      return {
        id: d.id,
        sku: d.sku,
        model: `${d.manufacturer} ${d.model}`,
        dateSold: d.dateSold ?? "",
        revenue,
        cost,
        profit: revenue - cost,
      }
    })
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
