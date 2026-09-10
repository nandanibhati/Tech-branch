export type DataWipeStatus = "DWP" | "DWF"

export type ICloudStatus = "LOCKED" | "UNLOCKED"

export type WarrantyStatus = "In Warranty" | "Out of Warranty"

// Not a fixed union — the list of channels is managed as CMS content in Settings.
export type SoldToChannel = string

/**
 * Client's "Action" column is really a workflow stage. We keep Action as the
 * free-text detail (e.g. "Send to Repair Guy B") and derive a clean Status
 * enum from it for the pipeline/filtering UI, since their sheet's own
 * Status column was defined but never populated.
 */
export type DeviceStatus =
  | "intake"
  | "testing"
  | "awaiting_repair"
  | "in_repair"
  | "ready_for_data_wipe"
  | "ready_for_qc"
  | "qc_failed"
  | "ready_to_list"
  | "ready_to_restock"
  | "listed"
  | "reserved"
  | "sold"
  | "returned"
  | "parts_only"
  | "scrap"

export type GradeLetter = "A" | "B" | "C" | "D" | "E"

export interface GradeRating {
  screen: GradeLetter
  body: GradeLetter
}

export interface RepairTimelineEvent {
  id: string
  date: string
  label: string
  technician?: string
  note?: string
  cost?: number
  returnedDate?: string
}

export interface QcChecklistItem {
  id: string
  label: string
  passed: boolean | null
}

export interface Device {
  id: string
  sku: string
  imei: string
  batchNo: string
  purchaseOrderId?: string
  enteredBy?: string
  dataWipeStatus: DataWipeStatus
  dataWipeDeadline?: string
  dataWipeDate?: string
  dataWipeNotes?: string

  manufacturer: string
  model: string
  capacity: string
  colour: string
  batteryHealth?: number
  quantity: number

  purchasePrice: number
  additionalCost: number
  supplier: string
  purchaseDate: string

  faultMentioned: string
  faultIdentified: string
  furtherNotes: string
  action: string

  grade: GradeRating
  status: DeviceStatus
  wholesaleVisible: boolean
  wholesalePrice?: number

  icloudStatus: ICloudStatus
  warranty: WarrantyStatus

  assignedTechnician?: string
  repairPartsCost: number
  repairLabourCost: number
  partsUsed: string[]
  repairTimeline: RepairTimelineEvent[]

  qcChecklist: QcChecklistItem[]
  qcResult: "Pass" | "Fail" | "Pending"
  qcNotes?: string

  ebayListingId?: string
  ebayListingUrl?: string
  dateListed?: string

  dateSold?: string
  salePrice?: number
  soldTo?: SoldToChannel
  customerName?: string
  trackingNumber?: string
  returnDetails?: string

  imageUrl?: string

  createdAt?: string
  updatedAt?: string
}

export const DEVICE_STATUS_META: Record<
  DeviceStatus,
  { label: string; tone: "neutral" | "info" | "warning" | "success" | "danger" | "brand" }
> = {
  intake: { label: "Intake", tone: "neutral" },
  testing: { label: "Awaiting Inspection", tone: "info" },
  awaiting_repair: { label: "Awaiting Repair", tone: "warning" },
  in_repair: { label: "Internal Repair", tone: "warning" },
  ready_for_data_wipe: { label: "Ready for Data Wipe", tone: "info" },
  ready_for_qc: { label: "Ready for QC", tone: "info" },
  qc_failed: { label: "QC Failed", tone: "danger" },
  ready_to_list: { label: "Ready to List", tone: "brand" },
  ready_to_restock: { label: "Ready to Restock", tone: "brand" },
  listed: { label: "Listed", tone: "info" },
  reserved: { label: "Reserved", tone: "warning" },
  sold: { label: "Sold", tone: "success" },
  returned: { label: "Returned", tone: "danger" },
  parts_only: { label: "Parts Only", tone: "neutral" },
  scrap: { label: "Scrap", tone: "danger" },
}
