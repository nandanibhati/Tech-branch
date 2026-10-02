"use client"

import { forwardRef, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Award,
  Boxes,
  Download,
  PackageCheck,
  PiggyBank,
  ShoppingBag,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { DateRangePopover } from "@/components/stock/filter-popover"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { useDeviceStore } from "@/lib/device-store"
import { useOrderStore } from "@/lib/order-store"
import type { Device } from "@/types/device"
import { exportRowsToCsv } from "@/lib/csv"
import { formatDate, formatGBP } from "@/lib/format"
import { NAV_STATE_KEYS, pushNavState } from "@/lib/nav-state"
import {
  computeInventorySummary,
  computeProfitLoss,
  computeRepairPerformance,
  computeSalesReport,
  type DateRange,
} from "@/lib/report-metrics"

const ReportCard = forwardRef<HTMLDivElement, { children: React.ReactNode }>(function ReportCard(
  { children },
  ref
) {
  return (
    <div ref={ref} className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft scroll-mt-4">
      {children}
    </div>
  )
})

function CardTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-3 text-sm font-semibold text-surface-900">{children}</h3>
}

// Clicking a summary tile should point at the detail already sitting further down the
// same report tab, not navigate away from the report entirely.
function scrollToSection(ref: React.RefObject<HTMLElement | null>) {
  ref.current?.scrollIntoView({ behavior: "smooth", block: "start" })
}

function SalesTab({
  orders,
  range,
  onOpenDevice,
}: {
  orders: ReturnType<typeof useOrderStore>["orders"]
  range: DateRange
  onOpenDevice: (sku: string) => void
}) {
  const report = useMemo(() => computeSalesReport(orders, range), [orders, range])
  const channelSectionRef = useRef<HTMLDivElement>(null)

  const tiles: StatTileData[] = [
    { label: "Total Revenue", value: formatGBP(report.totalRevenue), icon: Wallet, tone: "green", onClick: () => scrollToSection(channelSectionRef) },
    { label: "Units Sold", value: String(report.unitsSold), icon: ShoppingBag, tone: "blue", onClick: () => scrollToSection(channelSectionRef) },
    { label: "Avg Sale Price", value: formatGBP(report.avgSalePrice), icon: TrendingUp, tone: "purple" },
    { label: "Channels", value: String(report.byChannel.length), icon: Boxes, tone: "orange", onClick: () => scrollToSection(channelSectionRef) },
  ]

  const exportCsv = () => {
    exportRowsToCsv(
      ["Date Sold", "SKU", "Model", "Channel", "Sale Price"],
      report.rows.map((r) => [formatDate(r.date), r.sku, r.model, r.channel, r.price.toFixed(2)]),
      "sales-report.csv"
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <StatTileRow tiles={tiles} />
      <ReportCard ref={channelSectionRef}>
        <CardTitle>Revenue by Channel</CardTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Channel</TableHead>
              <TableHead>Units</TableHead>
              <TableHead>Revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.byChannel.map((c) => (
              <TableRow key={c.channel}>
                <TableCell>{c.channel}</TableCell>
                <TableCell>{c.units}</TableCell>
                <TableCell>{formatGBP(c.revenue)}</TableCell>
              </TableRow>
            ))}
            {report.byChannel.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="py-6 text-center text-muted-foreground">
                  No sales in this range.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ReportCard>
      <ReportCard>
        <div className="mb-3 flex items-center justify-between">
          <CardTitle>Sales Detail</CardTitle>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="size-4" /> Export CSV
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Price</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.rows.map((r, i) => (
              <TableRow key={`${r.sku}-${r.date}-${i}`} className="cursor-pointer" onClick={() => onOpenDevice(r.sku)}>
                <TableCell>{formatDate(r.date)}</TableCell>
                <TableCell>{r.sku}</TableCell>
                <TableCell>{r.model}</TableCell>
                <TableCell>{r.channel}</TableCell>
                <TableCell>{formatGBP(r.price)}</TableCell>
              </TableRow>
            ))}
            {report.rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                  No sales in this range.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ReportCard>
    </div>
  )
}

function InventoryTab({
  devices,
  onOpenDevice,
}: {
  devices: ReturnType<typeof useDeviceStore>["devices"]
  onOpenDevice: (id: string) => void
}) {
  const router = useRouter()
  const report = useMemo(() => computeInventorySummary(devices), [devices])
  const breakdownSectionRef = useRef<HTMLDivElement>(null)

  const goToStock = (presetFilters: Record<string, string[]>) => {
    pushNavState(NAV_STATE_KEYS.presetFilters, presetFilters)
    router.push("/stock")
  }

  const tiles: StatTileData[] = [
    { label: "Devices in Stock", value: String(report.totalUnits), icon: Boxes, tone: "blue", onClick: () => goToStock({}) },
    { label: "Stock Value", value: formatGBP(report.totalValue), icon: PiggyBank, tone: "green" },
    { label: "Avg Battery Health", value: `${report.avgBatteryHealth.toFixed(0)}%`, icon: PackageCheck, tone: "cyan" },
    { label: "Manufacturers", value: String(report.byManufacturer.length), icon: Award, tone: "purple", onClick: () => scrollToSection(breakdownSectionRef) },
  ]

  const exportCsv = () => {
    exportRowsToCsv(
      ["SKU", "Model", "Purchase Date", "Days in Stock", "Status"],
      report.agingRows.map((r) => [r.sku, r.model, formatDate(r.purchaseDate), r.daysInStock, r.status]),
      "inventory-summary.csv"
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <StatTileRow tiles={tiles} />
      <div ref={breakdownSectionRef} className="scroll-mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ReportCard>
          <CardTitle>By Status</CardTitle>
          <div className="flex flex-col gap-1 text-sm">
            {report.byStatus.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => goToStock({ status: [s.label] })}
                className="flex items-center justify-between rounded-md px-1.5 py-1 text-left transition-colors hover:bg-surface-100"
              >
                <span className="text-surface-600">{s.label.replaceAll("_", " ")}</span>
                <span className="font-medium text-surface-900">{s.count}</span>
              </button>
            ))}
          </div>
        </ReportCard>
        <ReportCard>
          <CardTitle>By Manufacturer</CardTitle>
          <div className="flex flex-col gap-1 text-sm">
            {report.byManufacturer.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => goToStock({ manufacturer: [s.label] })}
                className="flex items-center justify-between rounded-md px-1.5 py-1 text-left transition-colors hover:bg-surface-100"
              >
                <span className="text-surface-600">{s.label}</span>
                <span className="font-medium text-surface-900">{s.count}</span>
              </button>
            ))}
          </div>
        </ReportCard>
        <ReportCard>
          <CardTitle>By Grade</CardTitle>
          <div className="flex flex-col gap-1 text-sm">
            {report.byGrade.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => goToStock({ grade: [s.label] })}
                className="flex items-center justify-between rounded-md px-1.5 py-1 text-left transition-colors hover:bg-surface-100"
              >
                <span className="text-surface-600">Grade {s.label}</span>
                <span className="font-medium text-surface-900">{s.count}</span>
              </button>
            ))}
          </div>
        </ReportCard>
      </div>
      <ReportCard>
        <div className="mb-3 flex items-center justify-between">
          <CardTitle>Oldest Stock (Aging)</CardTitle>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="size-4" /> Export CSV
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>Purchase Date</TableHead>
              <TableHead>Days in Stock</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.agingRows.map((r) => (
              <TableRow key={r.id} className="cursor-pointer" onClick={() => onOpenDevice(r.id)}>
                <TableCell>{r.sku}</TableCell>
                <TableCell>{r.model}</TableCell>
                <TableCell>{formatDate(r.purchaseDate)}</TableCell>
                <TableCell>{r.daysInStock}</TableCell>
                <TableCell>{r.status.replaceAll("_", " ")}</TableCell>
              </TableRow>
            ))}
            {report.agingRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                  No devices in stock.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ReportCard>
    </div>
  )
}

function ProfitLossTab({
  orders,
  range,
  onOpenDevice,
}: {
  orders: ReturnType<typeof useOrderStore>["orders"]
  range: DateRange
  onOpenDevice: (sku: string) => void
}) {
  const report = useMemo(() => computeProfitLoss(orders, range), [orders, range])
  const detailSectionRef = useRef<HTMLDivElement>(null)

  const tiles: StatTileData[] = [
    { label: "Revenue", value: formatGBP(report.totalRevenue), icon: Wallet, tone: "green", onClick: () => scrollToSection(detailSectionRef) },
    { label: "Cost", value: formatGBP(report.totalCost), icon: Boxes, tone: "orange", onClick: () => scrollToSection(detailSectionRef) },
    { label: "Profit", value: formatGBP(report.totalProfit), icon: TrendingUp, tone: "blue", onClick: () => scrollToSection(detailSectionRef) },
    { label: "Margin", value: `${report.marginPct.toFixed(1)}%`, icon: PiggyBank, tone: "purple", onClick: () => scrollToSection(detailSectionRef) },
  ]

  const exportCsv = () => {
    exportRowsToCsv(
      ["SKU", "Model", "Date Sold", "Revenue", "Cost", "Profit"],
      report.rows.map((r) => [
        r.sku,
        r.model,
        formatDate(r.dateSold),
        r.revenue.toFixed(2),
        r.cost.toFixed(2),
        r.profit.toFixed(2),
      ]),
      "profit-loss-report.csv"
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <StatTileRow tiles={tiles} />
      <ReportCard ref={detailSectionRef}>
        <div className="mb-3 flex items-center justify-between">
          <CardTitle>Profit by Device</CardTitle>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="size-4" /> Export CSV
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>Date Sold</TableHead>
              <TableHead>Revenue</TableHead>
              <TableHead>Cost</TableHead>
              <TableHead>Profit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.rows.map((r, i) => (
              <TableRow key={`${r.sku}-${r.dateSold}-${i}`} className="cursor-pointer" onClick={() => onOpenDevice(r.sku)}>
                <TableCell>{r.sku}</TableCell>
                <TableCell>{r.model}</TableCell>
                <TableCell>{formatDate(r.dateSold)}</TableCell>
                <TableCell>{formatGBP(r.revenue)}</TableCell>
                <TableCell>{formatGBP(r.cost)}</TableCell>
                <TableCell className={r.profit < 0 ? "text-danger-600" : "text-success-700"}>
                  {formatGBP(r.profit)}
                </TableCell>
              </TableRow>
            ))}
            {report.rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                  No sales in this range.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ReportCard>
    </div>
  )
}

function RepairPerformanceTab({ devices }: { devices: ReturnType<typeof useDeviceStore>["devices"] }) {
  const rows = useMemo(() => computeRepairPerformance(devices), [devices])
  const detailSectionRef = useRef<HTMLDivElement>(null)

  const tiles: StatTileData[] = [
    { label: "Technicians", value: String(rows.length), icon: Wrench, tone: "purple", onClick: () => scrollToSection(detailSectionRef) },
    {
      label: "Devices Repaired",
      value: String(rows.reduce((s, r) => s + r.devicesHandled, 0)),
      icon: Boxes,
      tone: "blue",
      onClick: () => scrollToSection(detailSectionRef),
    },
  ]

  const exportCsv = () => {
    exportRowsToCsv(
      ["Technician", "Devices Handled", "Avg Repair Cost", "QC Pass", "QC Fail", "QC Pass Rate"],
      rows.map((r) => [
        r.technician,
        r.devicesHandled,
        r.avgRepairCost.toFixed(2),
        r.qcPass,
        r.qcFail,
        `${r.qcPassRate.toFixed(1)}%`,
      ]),
      "repair-performance.csv"
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <StatTileRow tiles={tiles} columns={4} />
      <ReportCard ref={detailSectionRef}>
        <div className="mb-3 flex items-center justify-between">
          <CardTitle>Technician Performance</CardTitle>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="size-4" /> Export CSV
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Technician</TableHead>
              <TableHead>Devices Handled</TableHead>
              <TableHead>Avg Repair Cost</TableHead>
              <TableHead>QC Pass</TableHead>
              <TableHead>QC Fail</TableHead>
              <TableHead>QC Pass Rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.technician}>
                <TableCell>{r.technician}</TableCell>
                <TableCell>{r.devicesHandled}</TableCell>
                <TableCell>{formatGBP(r.avgRepairCost)}</TableCell>
                <TableCell>{r.qcPass}</TableCell>
                <TableCell>{r.qcFail}</TableCell>
                <TableCell>{r.qcPassRate.toFixed(1)}%</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                  No repairs logged yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ReportCard>
    </div>
  )
}

export function ReportsPage() {
  const { devices, updateDevice } = useDeviceStore()
  const { orders } = useOrderStore()
  const [tab, setTab] = useState("sales")
  const [dateFrom, setDateFrom] = useState<string | undefined>(undefined)
  const [dateTo, setDateTo] = useState<string | undefined>(undefined)
  const range: DateRange = useMemo(() => ({ from: dateFrom, to: dateTo }), [dateFrom, dateTo])
  const dateFilterApplies = tab === "sales" || tab === "profit-loss"

  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )
  const openDevice = (id: string) => {
    setDrawerDeviceId(id)
    setDrawerOpen(true)
  }
  // Sales/Profit & Loss rows come from Orders now, which don't carry a device id — same
  // SKU lookup sales-orders-page.tsx uses to open the right device from an order row.
  const openDeviceBySku = (sku: string) => {
    const device = devices.find((d) => d.sku.trim().toLowerCase() === sku.trim().toLowerCase())
    if (device) openDevice(device.id)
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

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Reports</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Sales, inventory, profitability, and repair performance — generated from live stock data.
            </p>
          </div>
          {dateFilterApplies && (
            <DateRangePopover label="Date Sold" from={dateFrom} to={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t) }} />
          )}
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="sales">Sales & Revenue</TabsTrigger>
            <TabsTrigger value="inventory">Inventory Summary</TabsTrigger>
            <TabsTrigger value="profit-loss">Profit & Loss</TabsTrigger>
            <TabsTrigger value="repair">Repair Performance</TabsTrigger>
          </TabsList>

          <TabsContent value="sales" className="mt-4">
            <SalesTab orders={orders} range={range} onOpenDevice={openDeviceBySku} />
          </TabsContent>
          <TabsContent value="inventory" className="mt-4">
            <InventoryTab devices={devices} onOpenDevice={openDevice} />
          </TabsContent>
          <TabsContent value="profit-loss" className="mt-4">
            <ProfitLossTab orders={orders} range={range} onOpenDevice={openDeviceBySku} />
          </TabsContent>
          <TabsContent value="repair" className="mt-4">
            <RepairPerformanceTab devices={devices} />
          </TabsContent>
        </Tabs>
      </div>

      <DeviceDrawer
        device={drawerDevice}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialTab="device"
        onUpdateDevice={handleUpdateDevice}
      />
    </div>
  )
}
