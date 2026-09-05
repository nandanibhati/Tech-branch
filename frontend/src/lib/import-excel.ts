import * as XLSX from "xlsx"

import { addDaysFromToday } from "@/lib/dwf"
import type { Device, DeviceStatus, GradeLetter } from "@/types/device"

export interface ImportResult {
  devices: Device[]
  skippedRows: number
  sheetsRead: string[]
}

function normalizeHeader(h: unknown) {
  return String(h ?? "").trim().toLowerCase()
}

/** Client's "Action" column is a workflow-stage label; derive our clean Status enum from it. */
function statusFromAction(action: string): DeviceStatus {
  const a = action.toLowerCase()
  // "Internal Repair" (no named technician) stays in_repair. "Send to <technician>" — sent
  // out to a named repair guy — is awaiting_repair instead, per the client: that's "waiting
  // on them to actually pick it up/start", not literally in progress yet. "Send to
  // eBay"/"Send to customer" are sale/fulfillment actions, not repair ones — don't let the
  // "send to" substring alone sweep those in.
  if (a.includes("internal repair")) return "in_repair"
  if (a.includes("send to") && !a.includes("ebay") && !a.includes("customer")) return "awaiting_repair"
  if (a.includes("ready for data wipe") || a.includes("fixed ready")) return "ready_for_data_wipe"
  if (a.includes("ready to restock")) return "ready_to_restock"
  if (a.includes("ready to list")) return "ready_to_list"
  if (a.includes("listed")) return "listed"
  if (a.includes("selling parts")) return "parts_only"
  if (a.includes("sold")) return "sold"
  if (a.includes("return")) return "returned"
  return "testing"
}

// Mirrors statusFromAction's "send to X" detection to also capture *who* it was sent to —
// otherwise every imported in_repair device would have no assignedTechnician, making it
// invisible in the Repair page's per-technician grouping and the Repair Performance report
// (both group/filter on assignedTechnician, e.g. report-metrics.ts skips devices without it).
function technicianFromAction(action: string): string | undefined {
  const a = action.toLowerCase()
  if (!a.includes("send to") || a.includes("ebay") || a.includes("customer")) return undefined
  const m = action.match(/send to\s+(.+)/i)
  const name = m?.[1]?.trim()
  return name || undefined
}

function parseGrade(raw: string): { screen: GradeLetter; body: GradeLetter } {
  const m = raw.match(/([A-E])\s*\/\s*([A-E])/i)
  if (m) return { screen: m[1].toUpperCase() as GradeLetter, body: m[2].toUpperCase() as GradeLetter }
  const single = raw.match(/([A-E])/i)
  if (single) return { screen: single[1].toUpperCase() as GradeLetter, body: single[1].toUpperCase() as GradeLetter }
  return { screen: "B", body: "B" }
}

function parseCapacity(raw: string, model: string): string {
  const source = raw || model
  const m = source.match(/(\d+)\s*(gb|tb)/i)
  return m ? `${m[1]}${m[2].toLowerCase()}` : "unspecified"
}

function parseNumber(raw: string): number | undefined {
  const cleaned = raw.replace(/[^0-9.]/g, "")
  if (!cleaned) return undefined
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : undefined
}

/** Builds a column-name -> [indices] lookup so duplicate headers (e.g. two "FaultNo" columns) are both reachable. */
function buildHeaderIndex(headerRow: unknown[]) {
  const index = new Map<string, number[]>()
  headerRow.forEach((cell, i) => {
    const key = normalizeHeader(cell)
    if (!key) return
    if (!index.has(key)) index.set(key, [])
    index.get(key)!.push(i)
  })
  return index
}

function cellAt(row: unknown[], index: Map<string, number[]>, names: string[], occurrence = 0): string {
  for (const name of names) {
    const positions = index.get(name)
    if (positions && positions[occurrence] !== undefined) {
      const v = row[positions[occurrence]]
      if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim()
    }
  }
  return ""
}

// Accepts numeric IMEIs (14-16 digits) as well as alphanumeric serial numbers — tablets and
// laptops (iPad, MacBook, etc.) are tracked by serial, not IMEI, and a real device identifier
// never contains whitespace, so that's what separates a real value from placeholder text like
// "no imei" or "unknown serial".
function looksLikeImei(value: string) {
  const v = value.trim()
  if (!v || /\s/.test(v)) return false
  return v.length >= 5 && v.length <= 20 && /\d/.test(v)
}

// Devices needing a data wipe are sometimes tracked via a dedicated DWP/DWF column, but some
// suppliers' sheets only note it as free text in the fault/notes column (e.g. "Faulty DWF UP",
// "Data wipe Fail") — fall back to scanning those when there's no dedicated column, rather than
// silently defaulting every device to "wiped" (DWP).
const DWF_TEXT_PATTERN = /dwf|data\s*wipe\s*fail|can'?t\s*data\s*wipe/i

function rowToDevice(
  row: unknown[],
  index: Map<string, number[]>,
  fallbackBatch: string,
  seq: number,
  dataWipeDeadlineDays: number,
  qcChecklistLabels: string[]
): Device | null {
  // Some rows have placeholder text instead of a real IMEI (e.g. "no imei" — the technician
  // genuinely didn't have it on hand at intake). Fall back to the sheet's own SKU value as the
  // identifier rather than dropping the device entirely — it's still unique, just not a real
  // IMEI. Must be the SKU as actually written in the sheet, not the auto-generated fallback
  // below — otherwise a completely blank row would "have" a SKU and get imported as a phantom
  // device with no real data at all.
  const skuRaw = cellAt(row, index, ["sku", "sku no"])
  const imeiRaw = cellAt(row, index, ["imei"])
  const imei = looksLikeImei(imeiRaw) ? imeiRaw : skuRaw
  if (!imei) return null

  const sku = skuRaw || `${fallbackBatch}-${String(seq).padStart(3, "0")}`

  const dwpRaw = cellAt(row, index, ["dwp/dwf"])
  const faultCodeRaw = cellAt(row, index, ["faultcode", "fault code"])
  const dataWipeStatus: Device["dataWipeStatus"] = index.has("dwp/dwf")
    ? /dwf/i.test(dwpRaw)
      ? "DWF"
      : "DWP"
    : DWF_TEXT_PATTERN.test(faultCodeRaw)
      ? "DWF"
      : "DWP"
  const dataWipeDeadline = dataWipeStatus === "DWF" ? addDaysFromToday(dataWipeDeadlineDays) : undefined

  const manufacturer = cellAt(row, index, ["manufacturer"]).toUpperCase() || "UNKNOWN"
  const model = cellAt(row, index, ["model"])
  const capacity = parseCapacity(cellAt(row, index, ["capacity"]), model)
  const colour = cellAt(row, index, ["colour", "color"]) || "Unspecified"
  // Leave undefined (shown as "Not tested") rather than guessing a number when the sheet
  // doesn't track it — a fabricated 85% would look like a real measurement.
  const batteryHealth = parseNumber(cellAt(row, index, ["battery health"]))

  // Only use the real Box/Batch column — falling back to fallbackBatch (derived from the
  // sheet's tab name, e.g. "Sheet1" → "SHEE") would show a meaningless batch number on
  // sheets that don't track one, which is worse than leaving it blank.
  const batchNo = cellAt(row, index, ["boxid", "batch no", "job number"])

  // Some sheets use two identically-named "Fault" columns (one for the fault reported at
  // intake, one for what the technician actually found) rather than distinctly-named ones —
  // buildHeaderIndex tracks every occurrence of a repeated header, so occurrence 0/1 reaches
  // the first and second "Fault"/"FaultNo" column respectively.
  const faultMentioned = cellAt(row, index, ["fault mentioned"]) || cellAt(row, index, ["fault", "faultno"], 0)
  const faultIdentified = cellAt(row, index, ["fault identified"]) || cellAt(row, index, ["fault", "faultno"], 1)

  const packaging = cellAt(row, index, ["packaging"])
  const furtherNotes = [cellAt(row, index, ["further notes"]), packaging ? `Packaging: ${packaging}` : ""]
    .filter(Boolean)
    .join(" — ")

  // A sheet with no Action column at all, or one that has the column but leaves it blank
  // *and* has no fault notes either, means genuinely fresh, untouched stock — defaults to
  // "testing" (the first real workflow step, i.e. Awaiting Inspection) rather than "intake",
  // matching manual entry's default. A blank Action cell that DOES have fault notes recorded
  // is different — that device has already been triaged, just not assigned an action yet —
  // default those to "awaiting_repair" rather than "in_repair" (which implies a repair is
  // actually already in progress). Previously any blank Action cell defaulted straight to
  // "awaiting_repair" regardless of fault notes, which sent brand-new stock (blank action,
  // no faults, imported into a sheet that happens to have an Action column) to Awaiting
  // Repair instead of Awaiting Inspection.
  const actionRaw = cellAt(row, index, ["action"])
  const action = actionRaw || "Awaiting Triage"
  const hasFaultNotes = Boolean(faultMentioned || faultIdentified)
  const status: DeviceStatus = actionRaw
    ? statusFromAction(actionRaw)
    : hasFaultNotes
      ? "awaiting_repair"
      : "testing"
  const assignedTechnician =
    status === "in_repair" || status === "awaiting_repair" ? technicianFromAction(actionRaw) : undefined

  const grade = parseGrade(cellAt(row, index, ["grade"]))

  const quantity = Number(parseNumber(cellAt(row, index, ["qty:", "qty", "quantity"])) ?? 1)
  const purchasePrice = parseNumber(cellAt(row, index, ["price", "purchase price"])) ?? 0
  const additionalCost = parseNumber(cellAt(row, index, ["additional cost"])) ?? 0

  // Only trust an explicit "on"/"locked" value as evidence of a lock — an unrecognized
  // header or blank cell has no actual evidence either way, so default to UNLOCKED rather
  // than guessing LOCKED from the (unrelated) data-wipe status, which used to flag most
  // freshly-intaken stock as locked with nothing to back it up.
  const icloudRaw = cellAt(row, index, ["icloud", "icloud status", "icloud lock", "find my", "fmi"]).toUpperCase()
  const icloudStatus =
    !icloudRaw.includes("UNLOCK") && (icloudRaw === "ON" || icloudRaw.includes("LOCK")) ? "LOCKED" : "UNLOCKED"

  const warrantyRaw = cellAt(row, index, ["warranty"])
  const warranty = warrantyRaw.toLowerCase().includes("in warranty") ? "In Warranty" : "Out of Warranty"

  const dateSold = cellAt(row, index, ["date sold"]) || undefined
  const salePrice = parseNumber(cellAt(row, index, ["sale price"]))
  const soldToRaw = cellAt(row, index, ["sold to"])
  const returnDetails = cellAt(row, index, ["return details"]) || undefined

  return {
    id: imei,
    sku,
    imei,
    batchNo,
    dataWipeStatus,
    dataWipeDeadline,
    manufacturer,
    model: model || "Unknown Model",
    capacity,
    colour,
    batteryHealth,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
    purchasePrice,
    additionalCost,
    supplier: "Imported",
    purchaseDate: new Date().toISOString().slice(0, 10),
    faultMentioned,
    faultIdentified,
    furtherNotes,
    action,
    grade,
    status,
    wholesaleVisible: false,
    icloudStatus,
    warranty,
    assignedTechnician,
    repairPartsCost: 0,
    repairLabourCost: 0,
    partsUsed: [],
    repairTimeline: [
      { id: "ev-import", date: new Date().toISOString().slice(0, 10), label: "Imported from spreadsheet" },
    ],
    // Matches manual-entry-page.tsx's seeding so imported devices get the same QC
    // checklist as manually-added ones instead of showing "QC has not started" forever.
    qcChecklist: qcChecklistLabels.map((label, i) => ({ id: `qc-${i}`, label, passed: null })),
    qcResult: "Pending",
    dateSold,
    salePrice,
    soldTo: (soldToRaw as Device["soldTo"]) || undefined,
    trackingNumber: undefined,
    returnDetails,
  }
}

export async function importDevicesFromWorkbook(
  file: File,
  dataWipeDeadlineDays: number,
  qcChecklistLabels: string[]
): Promise<ImportResult> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: "array" })

  const devices: Device[] = []
  const sheetsRead: string[] = []
  let skippedRows = 0
  let seq = 1

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: "" })
    if (rows.length === 0) continue

    const headerRowIdx = rows.findIndex((r) => r.some((c) => normalizeHeader(c) === "imei"))
    if (headerRowIdx === -1) continue // sheet has no IMEI column, e.g. a "Repair" log sheet — not stock data

    const index = buildHeaderIndex(rows[headerRowIdx])
    const fallbackBatch = sheetName.replace(/\s+/g, "").slice(0, 4).toUpperCase() || "IMP"
    sheetsRead.push(sheetName)

    // The batch/job-number column is often only filled in on the first row of each batch
    // (a merged cell in the original spreadsheet) — carry the last seen value forward onto
    // the blank rows below it rather than leaving them with no batch number at all.
    let lastBatchNo = ""

    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      const device = rowToDevice(rows[r], index, fallbackBatch, seq, dataWipeDeadlineDays, qcChecklistLabels)
      if (device) {
        if (device.batchNo) lastBatchNo = device.batchNo
        else device.batchNo = lastBatchNo
        devices.push(device)
        seq++
      } else if (rows[r].some((c) => String(c).trim() !== "")) {
        skippedRows++
      }
    }
  }

  return { devices, skippedRows, sheetsRead }
}
