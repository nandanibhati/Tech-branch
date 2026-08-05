import { createColumnHelper } from "@tanstack/react-table"

import { cn } from "@/lib/utils"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatGBP, formatDate } from "@/lib/format"
import type { DataWipeStatus, Device } from "@/types/device"
import {
  GradeBadge,
  ICloudBadge,
  StatusChip,
  WarrantyBadge,
} from "@/components/stock/device-badges"
import { RowActionsMenu } from "@/components/stock/row-actions"

const columnHelper = createColumnHelper<Device>()

function BatteryHealthCell({ value }: { value: number }) {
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

export function buildColumns(
  onOpenDevice: (device: Device) => void,
  onUpdateDevice: (id: string, patch: Partial<Device>) => void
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
        <div onClick={(e) => e.stopPropagation()}>
          <Select
            value={row.original.dataWipeStatus}
            onValueChange={(v) => onUpdateDevice(row.original.id, { dataWipeStatus: v as DataWipeStatus })}
          >
            <SelectTrigger
              size="sm"
              className={cn(
                "h-6 w-[74px] gap-1 rounded-full border-none px-2 text-[11px] font-mono font-semibold shadow-none",
                row.original.dataWipeStatus === "DWP"
                  ? "bg-success-50 text-success-700"
                  : "bg-warning-50 text-warning-700"
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DWP">DWP</SelectItem>
              <SelectItem value="DWF">DWF</SelectItem>
            </SelectContent>
          </Select>
        </div>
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
    columnHelper.accessor("action", {
      header: "Action",
      size: 210,
      cell: (info) => (
        <Badge variant="outline" className="font-normal">
          {info.getValue()}
        </Badge>
      ),
    }),
    columnHelper.accessor("grade", {
      header: "Grade",
      size: 90,
      enableSorting: false,
      cell: (info) => <GradeBadge grade={info.getValue()} />,
    }),
    columnHelper.accessor("additionalCost", {
      header: "Additional Cost",
      size: 130,
      cell: (info) => <span className="tabular-nums">{info.getValue() ? formatGBP(info.getValue()) : "—"}</span>,
    }),
    columnHelper.accessor("icloudStatus", {
      header: "iCloud Status",
      size: 130,
      cell: (info) => <ICloudBadge status={info.getValue()} />,
    }),
    columnHelper.accessor("status", {
      header: "Current Status",
      size: 170,
      cell: (info) => <StatusChip status={info.getValue()} />,
    }),
    columnHelper.accessor("warranty", {
      header: "Warranty",
      size: 150,
      cell: (info) => <WarrantyBadge status={info.getValue()} />,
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
    columnHelper.display({
      id: "actions",
      size: 56,
      enableResizing: false,
      cell: ({ row }) => (
        <RowActionsMenu device={row.original} onOpenDevice={onOpenDevice} />
      ),
    }),
  ]
}
