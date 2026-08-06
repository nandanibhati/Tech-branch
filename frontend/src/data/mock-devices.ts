import type {
  Device,
  DeviceStatus,
  GradeLetter,
  QcChecklistItem,
  RepairTimelineEvent,
  SoldToChannel,
} from "@/types/device"

// Deterministic PRNG so the mock catalog is stable across reloads.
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
const rand = mulberry32(20260805)
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]
const pickWeighted = <T,>(entries: [T, number][]): T => {
  const total = entries.reduce((s, [, w]) => s + w, 0)
  let r = rand() * total
  for (const [value, weight] of entries) {
    r -= weight
    if (r <= 0) return value
  }
  return entries[entries.length - 1][0]
}
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min

const CATALOG: Record<string, { models: string[]; capacities: string[] }> = {
  APPLE: {
    models: [
      "IPHONE 12 64GB",
      "IPHONE 12 128GB",
      "IPHONE 12 MINI 64GB",
      "IPHONE 13 128GB",
      "IPHONE 13 PRO 128GB",
      "IPHONE 14 128GB",
      "IPHONE SE 2022 64GB",
      "IPHONE 15 128GB",
    ],
    capacities: ["64gb", "128gb", "256gb"],
  },
  SAMSUNG: {
    models: [
      "SM-G991F/DS S21 5G 128GB",
      "SM-G996B S21+ 5G 128GB",
      "SM-S911B S23+ 256GB",
      "SM-S921B S24 128GB",
      "SM-A236B/DSN A23 64GB",
      "SM-A356U1 A35 5G 128GB",
      "SM-F741B Z Flip6 5G 256GB",
      "SM-F956B Z Fold6 5G 256GB",
    ],
    capacities: ["64gb", "128gb", "256gb"],
  },
  GOOGLE: {
    models: ["XT2451-3 RAZR 50 512GB", "PIXEL 7A 5G 128GB", "PIXEL 8 128GB", "PIXEL 8 PRO 256GB"],
    capacities: ["128gb", "256gb", "512gb"],
  },
  DORO: {
    models: ["8100 32GB", "6060 4GB"],
    capacities: ["4gb", "32gb"],
  },
}
const MANUFACTURERS = Object.keys(CATALOG)

const COLOURS = ["Black", "White", "Blue", "Green", "Graphite", "Silver", "Midnight", "Lavender"]

const FAULTS = [
  "Touch Screen Faulty",
  "No Power Up",
  "No Image - Broken Glass/ LCD",
  "Water Damage",
  "Battery Faulty",
  "Software Issues",
  "Pin/ Lock Code",
  "Not Charging",
  "Camera Fault",
  "Speaker/Mic Fault",
]

const FURTHER_NOTES = [
  "Needs LCD",
  "Needs Battery",
  "Wrong IMEI",
  "FRP",
  "Fixed Ready for Data Wipe",
  "Google account",
  "Screen protector cracked only",
  "Minor cosmetic marks on frame",
  "",
  "",
]

const TECHNICIANS = [
  { code: "Repair Guy A", name: "Adam Kowalski" },
  { code: "Repair Guy B", name: "Callum Reed" },
  { code: "Repair Guy C", name: "Priya Shah" },
  { code: "Repair Guy D", name: "Dan Whitfield" },
]

const SUPPLIERS = [
  "CellXchange Wholesale Ltd",
  "Mobile Traders UK Ltd",
  "Recommerce Partners Ltd",
  "PhoneCycle Bulk Imports",
  "Nationwide Handset Auctions",
]

const SOLD_TO_CHANNELS: SoldToChannel[] = [
  "eBay",
  "Back Market",
  "Facebook Marketplace",
  "Trade Shopkeeper",
  "Private Customer",
]

const GRADES: GradeLetter[] = ["A", "B", "C", "D", "E"]

const QC_CHECKLIST_LABELS = [
  "Powers on & boots to home screen",
  "Screen / digitiser fully functional",
  "Battery health above 80%",
  "Cameras (front & rear) functional",
  "Speaker, mic & earpiece functional",
  "Charging port & wireless charging test",
  "Buttons & biometrics (Face/Touch ID)",
  "iCloud / Google account fully removed",
  "Factory reset & data wipe confirmed",
  "Cosmetic grading matches listing",
]

function daysAgo(n: number) {
  const d = new Date("2026-08-05T09:00:00Z")
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

function addDays(dateStr: string, n: number) {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

interface StatusPlan {
  status: DeviceStatus
  weight: number
}

const STATUS_PLAN: StatusPlan[] = [
  { status: "intake", weight: 6 },
  { status: "testing", weight: 8 },
  { status: "awaiting_repair", weight: 7 },
  { status: "in_repair", weight: 10 },
  { status: "ready_for_data_wipe", weight: 6 },
  { status: "ready_for_qc", weight: 6 },
  { status: "qc_failed", weight: 3 },
  { status: "ready_to_list", weight: 8 },
  { status: "ready_to_restock", weight: 4 },
  { status: "listed", weight: 12 },
  { status: "sold", weight: 20 },
  { status: "returned", weight: 3 },
  { status: "parts_only", weight: 4 },
]

function actionForStatus(status: DeviceStatus, tech?: string) {
  switch (status) {
    case "intake":
      return "Awaiting Triage"
    case "testing":
      return "Diagnostic Testing"
    case "awaiting_repair":
      return "Queued for Repair"
    case "in_repair":
      return tech ? `Send to ${tech}` : "Internal Repair"
    case "ready_for_data_wipe":
      return "Fixed Ready for Data Wipe"
    case "ready_for_qc":
      return "Ready for QC"
    case "qc_failed":
      return "Failed QC - Return to Repair"
    case "ready_to_list":
      return "Ready to List"
    case "ready_to_restock":
      return "Ready to Restock"
    case "listed":
      return "Listed (With date listed)"
    case "reserved":
      return "Reserved for Buyer"
    case "sold":
      return "Sold"
    case "returned":
      return "Customer Return Open"
    case "parts_only":
      return "Selling Parts Only"
    case "scrap":
      return "Scrapped - No Resale Value"
  }
}

function buildRepairTimeline(
  status: DeviceStatus,
  purchaseDate: string,
  tech: (typeof TECHNICIANS)[number] | undefined
): RepairTimelineEvent[] {
  const events: RepairTimelineEvent[] = [
    { id: "ev-intake", date: purchaseDate, label: "Received into stock", note: "Logged into batch intake" },
  ]
  const testDate = addDays(purchaseDate, 1)
  if (status !== "intake") {
    events.push({ id: "ev-test", date: testDate, label: "Diagnostic test completed" })
  }
  const repairStages: DeviceStatus[] = [
    "awaiting_repair",
    "in_repair",
    "ready_for_data_wipe",
    "ready_for_qc",
    "qc_failed",
    "ready_to_list",
    "ready_to_restock",
    "listed",
    "sold",
    "returned",
    "parts_only",
  ]
  if (tech && repairStages.includes(status)) {
    const repairDate = addDays(testDate, 1)
    const partsCost = int(5, 45)
    const labourCost = int(10, 30)
    events.push({
      id: "ev-repair",
      date: repairDate,
      label: `Sent to ${tech.name} (${tech.code})`,
      technician: tech.name,
      cost: partsCost + labourCost,
    })
  }
  return events
}

function buildQcChecklist(status: DeviceStatus): QcChecklistItem[] {
  const resolved = ["ready_for_qc", "qc_failed", "ready_to_list", "ready_to_restock", "listed", "sold"].includes(
    status
  )
  return QC_CHECKLIST_LABELS.map((label, i) => ({
    id: `qc-${i}`,
    label,
    passed: !resolved ? null : status === "qc_failed" ? i !== 7 : true,
  }))
}

function generateDevice(index: number, batchNo: string, batchOffsetDays: number): Device {
  const manufacturer = pick(MANUFACTURERS)
  const { models, capacities } = CATALOG[manufacturer]
  const model = pick(models)
  const capacity = pick(capacities)
  const colour = pick(COLOURS)
  const dataWipeStatus = pickWeighted<"DWP" | "DWF">([
    ["DWP", 6],
    ["DWF", 4],
  ])
  const status = pickWeighted(STATUS_PLAN.map((s) => [s.status, s.weight] as [DeviceStatus, number]))
  const needsTech = ["in_repair", "ready_for_data_wipe", "ready_for_qc", "qc_failed"].includes(status)
  const tech = needsTech || rand() > 0.5 ? pick(TECHNICIANS) : undefined

  const purchaseDate = daysAgo(batchOffsetDays + int(0, 3))
  const purchasePrice = int(35, 220)
  const additionalCost = rand() > 0.7 ? int(5, 30) : 0

  const icloudStatus = dataWipeStatus === "DWP" ? "UNLOCKED" : rand() > 0.4 ? "LOCKED" : "UNLOCKED"
  const warranty = rand() > 0.45 ? "In Warranty" : "Out of Warranty"

  const grade: Device["grade"] = { screen: pick(GRADES), body: pick(GRADES) }

  const isSold = status === "sold"
  const isListed = status === "listed" || isSold
  const dateListed = isListed ? addDays(purchaseDate, int(4, 10)) : undefined
  const dateSold = isSold ? addDays(dateListed ?? purchaseDate, int(1, 14)) : undefined
  const salePrice = isSold ? purchasePrice + additionalCost + int(15, 90) : undefined
  const soldTo = isSold ? pick(SOLD_TO_CHANNELS) : undefined

  const skuNumber = String(index + 1).padStart(3, "0")

  return {
    id: `${batchNo}-${skuNumber}`,
    sku: `${batchNo}-${skuNumber}`,
    imei: `35${int(1000000000, 9999999999)}`,
    batchNo,
    dataWipeStatus,
    manufacturer,
    model,
    capacity,
    colour,
    batteryHealth: int(76, 100),
    quantity: 1,
    purchasePrice,
    additionalCost,
    supplier: pick(SUPPLIERS),
    purchaseDate,
    faultMentioned: pick(FAULTS),
    faultIdentified: pick(FAULTS),
    furtherNotes: pick(FURTHER_NOTES),
    action: actionForStatus(status, tech?.code),
    grade,
    status,
    icloudStatus,
    warranty,
    assignedTechnician: tech?.name,
    repairPartsCost: tech ? int(5, 40) : 0,
    repairLabourCost: tech ? int(10, 30) : 0,
    partsUsed: tech ? [pick(["LCD Assembly", "Battery", "Back Glass", "Charging Flex", "Camera Module"])] : [],
    repairTimeline: buildRepairTimeline(status, purchaseDate, tech),
    qcChecklist: buildQcChecklist(status),
    qcResult: status === "qc_failed" ? "Fail" : ["ready_to_list", "listed", "sold", "ready_to_restock"].includes(status) ? "Pass" : "Pending",
    ebayListingId: isListed ? `EBY-${int(100000, 999999)}` : undefined,
    ebayListingUrl: isListed ? undefined : undefined,
    dateListed,
    dateSold,
    salePrice,
    soldTo,
    trackingNumber: isSold ? `TRK${int(100000000, 999999999)}GB` : undefined,
    returnDetails: status === "returned" ? "Customer reported no power up on arrival - inspection pending" : undefined,
  }
}

const BATCHES = [
  { code: "AG", batchNo: "235", offset: 1, count: 24 },
  { code: "AH", batchNo: "241", offset: 10, count: 22 },
  { code: "AJ", batchNo: "248", offset: 22, count: 26 },
  { code: "AK", batchNo: "252", offset: 35, count: 20 },
  { code: "AL", batchNo: "259", offset: 48, count: 18 },
]

export const MOCK_DEVICES: Device[] = BATCHES.flatMap((batch) => {
  const items: Device[] = []
  for (let i = 0; i < batch.count; i++) {
    const d = generateDevice(i, batch.code, batch.offset)
    d.batchNo = batch.batchNo
    items.push(d)
  }
  return items
})

export const TECHNICIAN_NAMES = TECHNICIANS.map((t) => t.name)
export const SUPPLIER_NAMES = SUPPLIERS
