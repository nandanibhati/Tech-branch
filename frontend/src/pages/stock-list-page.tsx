import { useCallback, useMemo, useState } from "react"
import type { RowSelectionState, VisibilityState } from "@tanstack/react-table"
import { Boxes, Lock, PackageCheck, Wrench } from "lucide-react"

import { DataTable, type Density } from "@/components/stock/data-table"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { StockToolbar } from "@/components/stock/stock-toolbar"
import { Toast, type ToastState } from "@/components/ui/toast"
import { exportDevicesToCsv } from "@/lib/csv"
import { importDevicesFromWorkbook } from "@/lib/import-excel"
import { MOCK_DEVICES, TECHNICIAN_NAMES } from "@/data/mock-devices"
import type { Device } from "@/types/device"
import { EMPTY_FILTERS, type StockFilters } from "@/types/filters"

function matchesFilters(device: Device, search: string, filters: StockFilters): boolean {
  if (search) {
    const q = search.toLowerCase()
    const haystack = [device.sku, device.imei, device.model, device.manufacturer, device.supplier, device.soldTo]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
    if (!haystack.includes(q)) return false
  }
  if (filters.status.length && !filters.status.includes(device.status)) return false
  if (filters.grade.length && !filters.grade.includes(device.grade.screen) && !filters.grade.includes(device.grade.body))
    return false
  if (filters.manufacturer.length && !filters.manufacturer.includes(device.manufacturer)) return false
  if (filters.capacity.length && !filters.capacity.includes(device.capacity)) return false
  if (filters.colour.length && !filters.colour.includes(device.colour)) return false
  if (filters.technician.length && !(device.assignedTechnician && filters.technician.includes(device.assignedTechnician)))
    return false
  if (filters.warranty.length && !filters.warranty.includes(device.warranty)) return false
  if (device.batteryHealth < filters.batteryHealth[0] || device.batteryHealth > filters.batteryHealth[1]) return false
  if (filters.purchaseDateFrom && device.purchaseDate < filters.purchaseDateFrom) return false
  if (filters.purchaseDateTo && device.purchaseDate > filters.purchaseDateTo) return false
  if (filters.saleDateFrom && (!device.dateSold || device.dateSold < filters.saleDateFrom)) return false
  if (filters.saleDateTo && (!device.dateSold || device.dateSold > filters.saleDateTo)) return false
  return true
}

let draftCounter = 1

export function StockListPage() {
  const [devices, setDevices] = useState<Device[]>(MOCK_DEVICES)
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<StockFilters>(EMPTY_FILTERS)
  const [density, setDensity] = useState<Density>("comfortable")
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [toast, setToast] = useState<ToastState | null>(null)

  const [drawerDevice, setDrawerDevice] = useState<Device | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState("device")

  const notify = useCallback((message: string, variant: ToastState["variant"] = "success") => {
    setToast({ id: Date.now(), message, variant })
  }, [])

  const filterOptions = useMemo(() => {
    const manufacturers = new Set<string>()
    const capacities = new Set<string>()
    const colours = new Set<string>()
    const technicians = new Set<string>(TECHNICIAN_NAMES)
    for (const d of devices) {
      manufacturers.add(d.manufacturer)
      capacities.add(d.capacity)
      colours.add(d.colour)
      if (d.assignedTechnician) technicians.add(d.assignedTechnician)
    }
    return {
      manufacturers: [...manufacturers].sort(),
      capacities: [...capacities].sort(),
      colours: [...colours].sort(),
      technicians: [...technicians].sort(),
    }
  }, [devices])

  const filteredDevices = useMemo(
    () => devices.filter((d) => matchesFilters(d, search, filters)),
    [devices, search, filters]
  )

  const selectedDevices = useMemo(
    () => filteredDevices.filter((d) => rowSelection[d.id]),
    [filteredDevices, rowSelection]
  )

  const tiles: StatTileData[] = useMemo(
    () => [
      { label: "Devices in Stock", value: String(devices.length), icon: Boxes, tone: "blue" },
      {
        label: "In Repair",
        value: String(devices.filter((d) => d.status === "in_repair" || d.status === "awaiting_repair").length),
        icon: Wrench,
        tone: "purple",
      },
      {
        label: "iCloud Locked",
        value: String(devices.filter((d) => d.icloudStatus === "LOCKED").length),
        icon: Lock,
        tone: "orange",
      },
      {
        label: "Sold",
        value: String(devices.filter((d) => d.status === "sold").length),
        icon: PackageCheck,
        tone: "green",
      },
    ],
    [devices]
  )

  const openDevice = useCallback((device: Device, tab = "device") => {
    setDrawerDevice(device)
    setDrawerTab(tab)
    setDrawerOpen(true)
  }, [])

  const handleAddDevice = useCallback(() => {
    const seq = draftCounter++
    const draft: Device = {
      id: `DRAFT-${Date.now()}-${seq}`,
      sku: `NEW-${String(seq).padStart(3, "0")}`,
      imei: "Pending scan",
      batchNo: "—",
      dataWipeStatus: "DWP",
      manufacturer: "Unspecified",
      model: "New Device — edit details",
      capacity: "unspecified",
      colour: "Unspecified",
      batteryHealth: 100,
      quantity: 1,
      purchasePrice: 0,
      additionalCost: 0,
      supplier: "",
      purchaseDate: new Date().toISOString().slice(0, 10),
      faultMentioned: "",
      faultIdentified: "",
      furtherNotes: "",
      action: "Awaiting Triage",
      grade: { screen: "B", body: "B" },
      status: "intake",
      icloudStatus: "UNLOCKED",
      warranty: "Out of Warranty",
      repairPartsCost: 0,
      repairLabourCost: 0,
      partsUsed: [],
      repairTimeline: [{ id: "ev-new", date: new Date().toISOString().slice(0, 10), label: "Added to stock" }],
      qcChecklist: [],
      qcResult: "Pending",
    }
    setDevices((prev) => [draft, ...prev])
    openDevice(draft, "device")
    notify("Draft device added — fill in details from the drawer.", "info")
  }, [notify, openDevice])

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const result = await importDevicesFromWorkbook(file)
        if (result.devices.length === 0) {
          notify(`No recognizable stock rows found in ${file.name}.`, "info")
          return
        }
        setDevices((prev) => {
          const byId = new Map(prev.map((d) => [d.id, d]))
          for (const d of result.devices) byId.set(d.id, d)
          return [...byId.values()]
        })
        notify(
          `Imported ${result.devices.length} device${result.devices.length === 1 ? "" : "s"} from ${file.name}${
            result.skippedRows ? ` (${result.skippedRows} rows skipped)` : ""
          }.`
        )
      } catch {
        notify(`Couldn't read ${file.name} — check it's a valid .xlsx file.`, "info")
      }
    },
    [notify]
  )

  const handleExportAll = useCallback(() => {
    exportDevicesToCsv(filteredDevices, "stock-list.csv")
    notify(`Exported ${filteredDevices.length} devices.`)
  }, [filteredDevices, notify])

  const handleExportSelected = useCallback(() => {
    exportDevicesToCsv(selectedDevices, "stock-list-selected.csv")
    notify(`Exported ${selectedDevices.length} selected devices.`)
  }, [selectedDevices, notify])

  const handleBulkDelete = useCallback(() => {
    const ids = new Set(selectedDevices.map((d) => d.id))
    setDevices((prev) => prev.filter((d) => !ids.has(d.id)))
    setRowSelection({})
    notify(`Deleted ${ids.size} device${ids.size === 1 ? "" : "s"}.`)
  }, [selectedDevices, notify])

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <StockToolbar
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
        options={filterOptions}
        selectedCount={selectedDevices.length}
        onAddDevice={handleAddDevice}
        onImportFile={handleImportFile}
        onExportAll={handleExportAll}
        onExportSelected={handleExportSelected}
        onBulkDelete={handleBulkDelete}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-6">
        <StatTileRow tiles={tiles} />

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {filteredDevices.length} of {devices.length} devices
          </span>
          <div className="flex items-center gap-1 rounded-lg bg-surface-100 p-1 text-xs font-medium">
            {(["comfortable", "compact"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={
                  "rounded-md px-2.5 py-1 capitalize transition-colors " +
                  (density === d ? "bg-card text-surface-800 shadow-sm" : "text-surface-500 hover:text-surface-700")
                }
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          data={filteredDevices}
          onOpenDevice={openDevice}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          density={density}
        />
      </div>

      <DeviceDrawer device={drawerDevice} open={drawerOpen} onOpenChange={setDrawerOpen} initialTab={drawerTab} />

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
