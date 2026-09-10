import { useEffect, useState } from "react"
import { createColumnHelper } from "@tanstack/react-table"

import { cn } from "@/lib/utils"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatGBP, formatDate } from "@/lib/format"
import { statusLabel, visibleStatuses } from "@/lib/status-options"
import {
  DEVICE_STATUS_META,
  type DataWipeStatus,
  type Device,
  type DeviceStatus,
  type GradeLetter,
  type WarrantyStatus,
} from "@/types/device"
import type { Settings } from "@/types/settings"
import { GradeBadge } from "@/components/stock/device-badges"
import { RowActionsMenu } from "@/components/stock/row-actions"

const columnHelper = createColumnHelper<Device>()

function BatteryHealthCell({ value }: { value: number | undefined }) {
  if (value === undefined) {
    return <span className="text-surface-400 italic">Not tested</span>
  }
  const tone = value >= 90 ? "bg-success-500" : value >= 80 ? "bg-warning-500" : "bg-danger-500"
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-surface-200">
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
      <span className="tabular-nums text-surface-700">{value}%</span>
    </div>
  )
}

function InlinePriceCell({ value, onSave }: { value: number | undefined; onSave: (v: number | undefined) => void }) {
  const [draft, setDraft] = useState(value !== undefined ? String(value) : "")

  // Row data can change out from under this cell (another edit round-tripping, a bulk
  // update, another tab) — without this, the input would keep showing whatever was typed
  // even after a save actually landed a different value.
  useEffect(() => {
    setDraft(value !== undefined ? String(value) : "")
  }, [value])

  const commit = () => {
    const trimmed = draft.trim()
    const parsed = trimmed === "" ? undefined : Number(trimmed)
    onSave(Number.isNaN(parsed) ? undefined : parsed)
  }

  return (
    <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-1">
      <span className="text-surface-400">£</span>
      <Input
        type="number"
        min={0}
        step="0.01"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur()
        }}
        placeholder="Not set"
        className="h-7 w-24 px-2 text-sm"
      />
    </div>
  )
}

function InlineSelectCell<T extends string>({
  value,
  onChange,
  options,
  colorClass,
  width = "w-fit",
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  colorClass: string
  width?: string
}) {
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger
          size="sm"
          className={cn(
            "h-6 gap-1 rounded-full border-none px-2 text-[11px] font-semibold shadow-none",
            width,
            colorClass
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

const STATUS_TONE_CLASS: Record<string, string> = {
  neutral: "bg-surface-100 text-surface-700",
  info: "bg-info-50 text-info-600",
  warning: "bg-warning-50 text-warning-700",
  success: "bg-success-50 text-success-700",
  danger: "bg-danger-50 text-danger-700",
  brand: "bg-brand-50 text-brand-700",
}

const GRADE_LETTERS: GradeLetter[] = ["A", "B", "C", "D", "E"]

function GradeCell({
  device,
  onUpdateDevice,
}: {
  device: Device
  onUpdateDevice: (id: string, patch: Partial<Device>) => void
}) {
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="rounded-md transition-opacity hover:opacity-80">
            <GradeBadge grade={device.grade} />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-56" onClick={(e) => e.stopPropagation()}>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-medium tracking-wide text-surface-400 uppercase">Screen</Label>
              <Select
                value={device.grade.screen}
                onValueChange={(v) =>
                  onUpdateDevice(device.id, { grade: { ...device.grade, screen: v as GradeLetter } })
                }
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GRADE_LETTERS.map((g) => (
                    <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-medium tracking-wide text-surface-400 uppercase">Body</Label>
              <Select
                value={device.grade.body}
                onValueChange={(v) =>
                  onUpdateDevice(device.id, { grade: { ...device.grade, body: v as GradeLetter } })
                }
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GRADE_LETTERS.map((g) => (
                    <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}

export function buildColumns(
  onOpenDevice: (device: Device) => void,
  onUpdateDevice: (id: string, patch: Partial<Device>) => void,
  onDeleteDevice: (device: Device) => void,
  settings: Settings
) {
  return [
    columnHelper.display({
      id: "select",
      size: 40,
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected()
              ? true
              : table.getIsSomePageRowsSelected()
                ? "indeterminate"
                : false
          }
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
          onClick={(e) => e.stopPropagation()}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableResizing: false,
    }),
    columnHelper.accessor("sku", {
      header: "SKU",
      size: 110,
      cell: (info) => (
        <span className="font-semibold text-brand-700">{info.getValue()}</span>
      ),
    }),
    columnHelper.accessor("imei", {
      header: "IMEI",
      size: 160,
      cell: (info) => <span className="font-mono text-[13px] text-surface-700">{info.getValue()}</span>,
    }),
    columnHelper.accessor("dataWipeStatus", {
      header: "DWP/DWF",
      size: 100,
      cell: ({ row }) => (
        <InlineSelectCell<DataWipeStatus>
          value={row.original.dataWipeStatus}
          onChange={(v) =>
            onUpdateDevice(row.original.id, {
              dataWipeStatus: v,
              // Auto-record the date the moment a device is marked wiped, so it's never
              // left blank just because this quick toggle (rather than the drawer form)
              // was used — and so it actually shows up under Data Wipe → Recently Completed.
              ...(v === "DWP" && !row.original.dataWipeDate
                ? { dataWipeDate: new Date().toISOString().slice(0, 10) }
                : {}),
            })
          }
          options={[
            { value: "DWP", label: "DWP" },
            { value: "DWF", label: "DWF" },
          ]}
          width="w-[74px]"
          colorClass={
            row.original.dataWipeStatus === "DWP" ? "bg-success-50 text-success-700" : "bg-warning-50 text-warning-700"
          }
        />
      ),
    }),
    columnHelper.accessor("manufacturer", {
      header: "Manufacturer",
      size: 130,
      cell: (info) => <span className="font-medium">{info.getValue()}</span>,
    }),
    columnHelper.accessor("model", {
      header: "Model",
      size: 240,
      cell: (info) => <span title={info.getValue()}>{info.getValue()}</span>,
    }),
    columnHelper.accessor("capacity", {
      header: "Capacity",
      size: 90,
      cell: (info) => info.getValue().toUpperCase(),
    }),
    columnHelper.accessor("colour", {
      header: "Colour",
      size: 100,
    }),
    columnHelper.accessor("batteryHealth", {
      header: "Battery Health",
      size: 130,
      cell: (info) => <BatteryHealthCell value={info.getValue()} />,
    }),
    columnHelper.accessor("quantity", {
      header: "Quantity",
      size: 90,
      cell: (info) => <span className="tabular-nums">{info.getValue()}</span>,
    }),
    columnHelper.accessor("purchasePrice", {
      header: "Purchase Price",
      size: 120,
      cell: (info) => <span className="tabular-nums">{formatGBP(info.getValue())}</span>,
    }),
    columnHelper.accessor("faultMentioned", {
      header: "Fault Mentioned",
      size: 190,
      cell: (info) => <span className="text-surface-600">{info.getValue() || "—"}</span>,
    }),
    columnHelper.accessor("faultIdentified", {
      header: "Fault Identified",
      size: 190,
      cell: (info) => <span className="text-surface-600">{info.getValue() || "—"}</span>,
    }),
    columnHelper.accessor("furtherNotes", {
      header: "Further Notes",
      size: 190,
      cell: (info) => <span className="text-surface-500">{info.getValue() || "—"}</span>,
    }),
    columnHelper.accessor("grade", {
      header: "Grade",
      size: 90,
      enableSorting: false,
      cell: ({ row }) => <GradeCell device={row.original} onUpdateDevice={onUpdateDevice} />,
    }),
    columnHelper.accessor("additionalCost", {
      header: "Additional Cost",
      size: 130,
      cell: (info) => <span className="tabular-nums">{info.getValue() ? formatGBP(info.getValue()) : "—"}</span>,
    }),
    columnHelper.accessor("status", {
      header: "Current Status",
      size: 190,
      cell: ({ row }) => {
        // A device already sitting on a status the client has since hidden (e.g. old
        // "Intake" devices after hiding that status) still needs its own value in the
        // options list — otherwise the Select can't find a match and shows blank.
        const visible = visibleStatuses(settings)
        const options = (visible.includes(row.original.status) ? visible : [row.original.status, ...visible]).map(
          (value) => ({ value, label: statusLabel(settings, value) })
        )
        return (
          <InlineSelectCell<DeviceStatus>
            value={row.original.status}
            onChange={(v) => onUpdateDevice(row.original.id, { status: v })}
            options={options}
            width="w-[160px]"
            colorClass={STATUS_TONE_CLASS[DEVICE_STATUS_META[row.original.status].tone]}
          />
        )
      },
    }),
    columnHelper.accessor("warranty", {
      header: "Warranty",
      size: 160,
      cell: ({ row }) => (
        <InlineSelectCell<WarrantyStatus>
          value={row.original.warranty}
          onChange={(v) => onUpdateDevice(row.original.id, { warranty: v })}
          options={[
            { value: "In Warranty", label: "In Warranty" },
            { value: "Out of Warranty", label: "Out of Warranty" },
          ]}
          width="w-[130px]"
          colorClass={
            row.original.warranty === "In Warranty" ? "bg-brand-50 text-brand-700" : "bg-surface-100 text-surface-600"
          }
        />
      ),
    }),
    columnHelper.accessor("dateSold", {
      header: "Date Sold",
      size: 110,
      cell: (info) => formatDate(info.getValue()),
    }),
    columnHelper.accessor("salePrice", {
      header: "Sale Price",
      size: 110,
      cell: (info) => (info.getValue() ? formatGBP(info.getValue()) : "—"),
    }),
    columnHelper.accessor("soldTo", {
      header: "Sold To",
      size: 150,
      cell: (info) => info.getValue() ?? "—",
    }),
    columnHelper.accessor("returnDetails", {
      header: "Return Details",
      size: 220,
      cell: (info) => <span className="text-surface-500">{info.getValue() || "—"}</span>,
    }),
    // Hidden by default on the main Stock List (nothing there needs it) — shown on the
    // admin Wholesale page instead, via that page's own columnVisibility preset. A
    // separate, staff-set selling price for the wholesale channel — never purchasePrice
    // (internal cost), which the wholesale-facing read never even receives.
    columnHelper.accessor("wholesalePrice", {
      header: "Wholesale Price",
      size: 140,
      cell: (info) => (
        <InlinePriceCell
          value={info.getValue()}
          onSave={(v) => onUpdateDevice(info.row.original.id, { wholesalePrice: v })}
        />
      ),
    }),
    columnHelper.accessor("wholesaleVisible", {
      header: "Wholesale Visible",
      size: 130,
      cell: (info) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Checkbox
            checked={info.getValue()}
            onCheckedChange={(v) => onUpdateDevice(info.row.original.id, { wholesaleVisible: v === true })}
          />
        </div>
      ),
    }),
    columnHelper.display({
      id: "actions",
      size: 56,
      enableResizing: false,
      cell: ({ row }) => (
        <RowActionsMenu device={row.original} onOpenDevice={onOpenDevice} onDeleteDevice={onDeleteDevice} />
      ),
    }),
  ]
}
