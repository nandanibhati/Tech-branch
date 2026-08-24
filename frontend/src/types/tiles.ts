import type {
  DataWipeStatus,
  Device,
  DeviceStatus,
  GradeLetter,
  ICloudStatus,
  SoldToChannel,
  WarrantyStatus,
} from "@/types/device"
import { DEVICE_STATUS_META } from "@/types/device"
import { formatGBP } from "@/lib/format"
import { isDwfOverdue } from "@/lib/dwf"
import { EMPTY_FILTERS, type StockFilters } from "@/types/filters"

export type TileTone = "blue" | "purple" | "orange" | "green" | "cyan"

export type TileIconKey =
  | "Boxes"
  | "Wrench"
  | "Tag"
  | "PackageCheck"
  | "Lock"
  | "LockOpen"
  | "ShieldCheck"
  | "ShieldOff"
  | "Smartphone"
  | "Truck"
  | "Users"
  | "AlertTriangle"
  | "CheckCircle2"
  | "Clock"
  | "Wallet"
  | "ShoppingBag"
  | "ShieldAlert"
  | "Timer"

// Devices that no longer count as "in stock" once they're off the shelf for good —
// sold, returned to a supplier, or stripped down to parts. Exported so the Stock List
// page can filter its own table by the exact same rule (client: "the only things that
// should be minus from the devices are the devices sold or devices allocated for
// parts" — awaiting/in repair devices stay in the list) instead of drifting out of sync.
export const OUT_OF_STOCK_STATUSES: DeviceStatus[] = ["sold", "returned", "parts_only"]

export type TileMetric =
  | { type: "total" }
  | { type: "inStock" }
  | { type: "status"; value: DeviceStatus }
  | { type: "icloud"; value: ICloudStatus }
  | { type: "warranty"; value: WarrantyStatus }
  | { type: "dataWipe"; value: DataWipeStatus }
  | { type: "grade"; value: GradeLetter }
  | { type: "soldTo"; value: SoldToChannel }
  | { type: "totalPurchaseCost" }
  | { type: "dwfOverdue" }

export interface TileConfig {
  id: string
  label: string
  icon: TileIconKey
  tone: TileTone
  metric: TileMetric
}

export function computeTileValue(devices: Device[], metric: TileMetric): number {
  switch (metric.type) {
    case "total":
      return devices.length
    case "inStock":
      return devices.filter((d) => !OUT_OF_STOCK_STATUSES.includes(d.status)).length
    case "status":
      return devices.filter((d) => d.status === metric.value).length
    case "icloud":
      return devices.filter((d) => d.icloudStatus === metric.value).length
    case "warranty":
      return devices.filter((d) => d.warranty === metric.value).length
    case "dataWipe":
      return devices.filter((d) => d.dataWipeStatus === metric.value).length
    case "grade":
      return devices.filter((d) => d.grade.screen === metric.value || d.grade.body === metric.value).length
    case "soldTo":
      return devices.filter((d) => d.soldTo === metric.value).length
    case "totalPurchaseCost":
      return devices.reduce((sum, d) => sum + d.purchasePrice + d.additionalCost, 0)
    case "dwfOverdue":
      return devices.filter(isDwfOverdue).length
  }
}

export function isCurrencyMetric(metric: TileMetric): boolean {
  return metric.type === "totalPurchaseCost"
}

export function formatTileValue(metric: TileMetric, value: number): string {
  return isCurrencyMetric(metric) ? formatGBP(value) : String(value)
}

export function describeMetric(metric: TileMetric): string {
  switch (metric.type) {
    case "total":
      return "All devices"
    case "inStock":
      return "Devices not yet sold, returned, or stripped for parts"
    case "status":
      return `Status = ${DEVICE_STATUS_META[metric.value].label}`
    case "icloud":
      return `iCloud = ${metric.value === "LOCKED" ? "Locked" : "Unlocked"}`
    case "warranty":
      return `Warranty = ${metric.value}`
    case "dataWipe":
      return `Data Wipe = ${metric.value}`
    case "grade":
      return `Grade = ${metric.value} (screen or body)`
    case "soldTo":
      return `Sold To = ${metric.value}`
    case "totalPurchaseCost":
      return "Sum of purchase + additional cost"
    case "dwfOverdue":
      return "DWF devices past their data-wipe deadline"
  }
}

// Lets a tile drive the stock list's filters when clicked. Returns undefined for metrics
// with no filter equivalent (a raw currency total has nothing to filter on; "dwfOverdue" is
// approximated by the DWF status since "overdue" itself isn't a filterable field) — those
// tiles just aren't made clickable.
export function tileMetricToFilters(metric: TileMetric): Partial<StockFilters> | undefined {
  switch (metric.type) {
    case "total":
      return { ...EMPTY_FILTERS }
    case "inStock":
      return {
        status: (Object.keys(DEVICE_STATUS_META) as DeviceStatus[]).filter(
          (s) => !OUT_OF_STOCK_STATUSES.includes(s)
        ),
      }
    case "status":
      return { status: [metric.value] }
    case "icloud":
      return { icloudStatus: [metric.value] }
    case "warranty":
      return { warranty: [metric.value] }
    case "dataWipe":
      return { dataWipeStatus: [metric.value] }
    case "grade":
      return { grade: [metric.value] }
    case "soldTo":
      return { soldTo: [metric.value] }
    case "totalPurchaseCost":
      return undefined
    case "dwfOverdue":
      return { dataWipeStatus: ["DWF"] }
  }
}

export const STOCK_DEFAULT_TILE_CONFIGS: TileConfig[] = [
  { id: "tile-in-stock", label: "Devices in Stock", icon: "Boxes", tone: "blue", metric: { type: "inStock" } },
  { id: "tile-in-repair", label: "Internal Repair", icon: "Wrench", tone: "purple", metric: { type: "status", value: "in_repair" } },
  { id: "tile-listed", label: "Items Listed", icon: "Tag", tone: "orange", metric: { type: "status", value: "listed" } },
  { id: "tile-sold", label: "Sold", icon: "PackageCheck", tone: "green", metric: { type: "status", value: "sold" } },
]

export const DASHBOARD_DEFAULT_TILE_CONFIGS: TileConfig[] = [
  { id: "tile-dash-in-stock", label: "Devices in Stock", icon: "Boxes", tone: "blue", metric: { type: "inStock" } },
  { id: "tile-dash-ebay", label: "eBay Orders", icon: "ShoppingBag", tone: "cyan", metric: { type: "soldTo", value: "eBay" } },
  { id: "tile-dash-in-repair", label: "Internal Repair", icon: "Wrench", tone: "purple", metric: { type: "status", value: "in_repair" } },
  { id: "tile-dash-sold", label: "Sold", icon: "PackageCheck", tone: "green", metric: { type: "status", value: "sold" } },
  { id: "tile-dash-purchases", label: "Total Purchases", icon: "Wallet", tone: "orange", metric: { type: "totalPurchaseCost" } },
]
