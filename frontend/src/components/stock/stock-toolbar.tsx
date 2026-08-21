import { useRef } from "react"
import {
  ClipboardList,
  Download,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DateRangePopover, FilterPopover, RangePopover } from "@/components/stock/filter-popover"
import { useSettingsStore } from "@/lib/settings-store"
import { visibleDataWipeStatuses, visibleGrades, visibleStatusOptions, visibleWarrantyStatuses } from "@/lib/status-options"
import { type DeviceStatus, type GradeLetter } from "@/types/device"
import { countActiveFilters, EMPTY_FILTERS, type StockFilters } from "@/types/filters"

interface FilterOptions {
  manufacturers: string[]
  capacities: string[]
  colours: string[]
  technicians: string[]
}

export function StockToolbar({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  options,
  selectedCount,
  onAddDevice,
  onImportFile,
  importing,
  onExportAll,
  onExportSelected,
  onBulkEdit,
  onBulkDelete,
}: {
  search: string
  onSearchChange: (v: string) => void
  filters: StockFilters
  onFiltersChange: (f: StockFilters) => void
  options: FilterOptions
  selectedCount: number
  onAddDevice: () => void
  onImportFile: (file: File) => void
  importing: boolean
  onExportAll: () => void
  onExportSelected: () => void
  onBulkEdit: () => void
  onBulkDelete: () => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { settings } = useSettingsStore()
  const activeCount = countActiveFilters(filters)

  const set = <K extends keyof StockFilters>(key: K, value: StockFilters[K]) =>
    onFiltersChange({ ...filters, [key]: value })

  return (
    <div className="flex flex-col gap-4 border-b border-surface-200 bg-card px-6 py-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Stock List</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage every device throughout its refurbishment lifecycle.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onImportFile(file)
              e.target.value = ""
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            {importing ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            {importing ? "Importing…" : "Import Excel"}
          </Button>
          <Button variant="secondary" size="sm" onClick={onExportAll}>
            <Download className="size-4" /> Export
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" disabled={selectedCount === 0}>
                <ClipboardList className="size-4" /> Bulk Actions
                {selectedCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-brand-600 px-1.5 py-0 text-[11px] font-semibold text-white">
                    {selectedCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onExportSelected}>
                <Download /> Export selected ({selectedCount})
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onBulkEdit}>
                <Pencil /> Edit selected
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={onBulkDelete}>
                <Trash2 /> Delete selected
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" onClick={onAddDevice}>
            <Plus className="size-4" /> Add Device
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-surface-400" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search IMEI, SKU, model, supplier, customer…"
            className="h-9 pl-9"
          />
        </div>

        <div className="mx-1 h-6 w-px bg-surface-200" />

        <FilterPopover
          label="Status"
          options={visibleStatusOptions(settings)}
          selected={filters.status}
          onChange={(v) => set("status", v as DeviceStatus[])}
        />
        <FilterPopover
          label="Grade"
          options={visibleGrades(settings).map((g) => ({ value: g, label: `Grade ${g}` }))}
          selected={filters.grade}
          onChange={(v) => set("grade", v as GradeLetter[])}
        />
        <FilterPopover
          label="Data Wipe"
          options={visibleDataWipeStatuses(settings).map((v) => ({ value: v, label: v }))}
          selected={filters.dataWipeStatus}
          onChange={(v) => set("dataWipeStatus", v as StockFilters["dataWipeStatus"])}
        />
        <FilterPopover
          label="Manufacturer"
          options={options.manufacturers.map((m) => ({ value: m, label: m }))}
          selected={filters.manufacturer}
          onChange={(v) => set("manufacturer", v)}
        />
        <FilterPopover
          label="Storage"
          options={options.capacities.map((c) => ({ value: c, label: c.toUpperCase() }))}
          selected={filters.capacity}
          onChange={(v) => set("capacity", v)}
        />
        <FilterPopover
          label="Colour"
          options={options.colours.map((c) => ({ value: c, label: c }))}
          selected={filters.colour}
          onChange={(v) => set("colour", v)}
        />
        <RangePopover
          label="Battery Health"
          min={0}
          max={100}
          value={filters.batteryHealth}
          onChange={(v) => set("batteryHealth", v)}
        />
        <FilterPopover
          label="Technician"
          options={options.technicians.map((t) => ({ value: t, label: t }))}
          selected={filters.technician}
          onChange={(v) => set("technician", v)}
        />
        <FilterPopover
          label="Warranty"
          options={visibleWarrantyStatuses(settings).map((v) => ({ value: v, label: v }))}
          selected={filters.warranty}
          onChange={(v) => set("warranty", v as StockFilters["warranty"])}
        />
        <DateRangePopover
          label="Purchase Date"
          from={filters.purchaseDateFrom}
          to={filters.purchaseDateTo}
          onChange={(from, to) => onFiltersChange({ ...filters, purchaseDateFrom: from, purchaseDateTo: to })}
        />
        <DateRangePopover
          label="Sale Date"
          from={filters.saleDateFrom}
          to={filters.saleDateTo}
          onChange={(from, to) => onFiltersChange({ ...filters, saleDateFrom: from, saleDateTo: to })}
        />

        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onFiltersChange(EMPTY_FILTERS)}
            className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-surface-500 hover:text-danger-600"
          >
            <X className="size-3.5" /> Clear filters ({activeCount})
          </button>
        )}
      </div>
    </div>
  )
}
