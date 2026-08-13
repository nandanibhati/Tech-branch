import type { Device } from "@/types/device"
import { formatDate } from "@/lib/format"

const HEADERS = [
  "SKU",
  "DWP/DWF",
  "Manufacturer",
  "Model",
  "Capacity",
  "Colour",
  "Battery Health",
  "IMEI",
  "Quantity",
  "Purchase Price",
  "Fault Mentioned",
  "Fault Identified",
  "Further Notes",
  "Action",
  "Grade",
  "Additional Cost",
  "iCloud Status",
  "Current Status",
  "Warranty",
  "Date Sold",
  "Sale Price",
  "Sold To",
  "Return Details",
]

function escapeCsv(value: string) {
  // CSV/formula injection guard: a cell starting with =, +, -, or @ runs as a formula when
  // the export is opened in Excel/Sheets (e.g. a device note of "=CMD(...)"). Prefixing with
  // a single quote forces it to be read as literal text instead, same as Excel's own guard.
  const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value
  if (/[",\n]/.test(safeValue)) return `"${safeValue.replace(/"/g, '""')}"`
  return safeValue
}

function downloadCsv(lines: string, filename: string) {
  const blob = new Blob(["﻿" + lines], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function exportRowsToCsv(headers: string[], rows: (string | number)[][], filename: string) {
  const lines = [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsv(String(cell))).join(","))
    .join("\r\n")
  downloadCsv(lines, filename)
}

function deviceToRow(d: Device): string[] {
  return [
    d.sku,
    d.dataWipeStatus,
    d.manufacturer,
    d.model,
    d.capacity,
    d.colour,
    d.batteryHealth !== undefined ? `${d.batteryHealth}%` : "Not tested",
    d.imei,
    String(d.quantity),
    d.purchasePrice.toFixed(2),
    d.faultMentioned,
    d.faultIdentified,
    d.furtherNotes,
    d.action,
    `Grade ${d.grade.screen}/${d.grade.body}`,
    d.additionalCost ? d.additionalCost.toFixed(2) : "",
    d.icloudStatus === "LOCKED" ? "ON" : "OFF",
    d.status,
    d.warranty,
    d.dateSold ? formatDate(d.dateSold) : "",
    d.salePrice ? d.salePrice.toFixed(2) : "",
    d.soldTo ?? "",
    d.returnDetails ?? "",
  ]
}

export function exportDevicesToCsv(devices: Device[], filename: string) {
  const lines = [HEADERS, ...devices.map(deviceToRow)]
    .map((row) => row.map((cell) => escapeCsv(String(cell))).join(","))
    .join("\r\n")
  downloadCsv(lines, filename)
}
