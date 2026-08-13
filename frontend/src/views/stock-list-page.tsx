"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import type { RowSelectionState, VisibilityState } from "@tanstack/react-table"
import { Settings2 } from "lucide-react"

import { DataTable, type Density } from "@/components/stock/data-table"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { StockToolbar } from "@/components/stock/stock-toolbar"
import { TileManagerSheet } from "@/components/stock/tile-manager"
import { Button } from "@/components/ui/button"
import { Toast, type ToastState } from "@/components/ui/toast"
import { exportDevicesToCsv } from "@/lib/csv"
import { useDeviceStore } from "@/lib/device-store"
import { importDevicesFromWorkbook } from "@/lib/import-excel"
import { TILE_ICONS } from "@/lib/tile-icons"
import { NAV_STATE_KEYS, popNavState } from "@/lib/nav-state"
import { useSettingsStore } from "@/lib/settings-store"
import { loadTileConfigs, saveTileConfigs } from "@/lib/tile-store"
import type { Device } from "@/types/device"
import { EMPTY_FILTERS, type StockFilters } from "@/types/filters"
import { computeTileValue, formatTileValue, STOCK_DEFAULT_TILE_CONFIGS, type TileConfig } from "@/types/tiles"

const STOCK_TILES_STORAGE_KEY = "techbranch:stock-stat-tiles"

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
  if (filters.dataWipeStatus.length && !filters.dataWipeStatus.includes(device.dataWipeStatus)) return false
  // Untested devices (no batteryHealth) aren't excluded by a battery range filter — there's
  // no reading to compare against, so hiding them would be misleading rather than helpful.
  if (
    device.batteryHealth !== undefined &&
    (device.batteryHealth < filters.batteryHealth[0] || device.batteryHealth > filters.batteryHealth[1])
  )
    return false
  if (filters.purchaseDateFrom && device.purchaseDate < filters.purchaseDateFrom) return false
  if (filters.purchaseDateTo && device.purchaseDate > filters.purchaseDateTo) return false
  if (filters.saleDateFrom && (!device.dateSold || device.dateSold < filters.saleDateFrom)) return false
  if (filters.saleDateTo && (!device.dateSold || device.dateSold > filters.saleDateTo)) return false
  return true
}

export function StockListPage() {
  const router = useRouter()
  const { devices: allDevices, updateDevice, removeDevices, importDevices } = useDeviceStore()
  const { settings } = useSettingsStore()
  // Devices marked "Parts Only" move to Parts Inventory instead of staying in the sellable stock list.
  const devices = useMemo(() => allDevices.filter((d) => d.status !== "parts_only"), [allDevices])
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<StockFilters>(EMPTY_FILTERS)
  const [density, setDensity] = useState<Density>("comfortable")
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [importing, setImporting] = useState(false)
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [toast, setToast] = useState<ToastState | null>(null)
  // Starts from the defaults (matching the server-rendered output), then syncs the
  // real saved config in an effect once we're running in the browser.
  const [tileConfigs, setTileConfigs] = useState<TileConfig[]>(STOCK_DEFAULT_TILE_CONFIGS)
  const [tileManagerOpen, setTileManagerOpen] = useState(false)

  useEffect(() => {
    setTileConfigs(loadTileConfigs(STOCK_TILES_STORAGE_KEY, STOCK_DEFAULT_TILE_CONFIGS))
  }, [])

  // Persists directly on change rather than via a `useEffect` keyed on `tileConfigs` —
  // that effect would also fire on the mount sync above with the stale default closure,
  // overwriting the just-loaded saved config (a mount effect + a persist effect keyed on
  // the same state race each other otherwise — see git history on this file for details).
  const handleTileConfigsChange = useCallback((next: TileConfig[]) => {
    setTileConfigs(next)
    saveTileConfigs(STOCK_TILES_STORAGE_KEY, next)
  }, [])

  useEffect(() => {
    const presetFilters = popNavState<Partial<StockFilters>>(NAV_STATE_KEYS.presetFilters)
    if (presetFilters) setFilters({ ...EMPTY_FILTERS, ...presetFilters })
    const presetSearch = popNavState<string>(NAV_STATE_KEYS.presetSearch)
    if (presetSearch) setSearch(presetSearch)
  }, [])

  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState("device")

  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )

  const notify = useCallback((message: string, variant: ToastState["variant"] = "success") => {
    setToast({ id: Date.now(), message, variant })
  }, [])

  const filterOptions = useMemo(() => {
    const manufacturers = new Set<string>()
    const capacities = new Set<string>()
    const colours = new Set<string>()
    const technicians = new Set<string>(settings.technicians)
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
  }, [devices, settings.technicians])

  const filteredDevices = useMemo(
    () => devices.filter((d) => matchesFilters(d, search, filters)),
    [devices, search, filters]
  )

  const selectedDevices = useMemo(
    () => filteredDevices.filter((d) => rowSelection[d.id]),
    [filteredDevices, rowSelection]
  )

  const tiles: StatTileData[] = useMemo(
    () =>
      tileConfigs.map((t) => ({
        label: t.label,
        value: formatTileValue(t.metric, computeTileValue(devices, t.metric)),
        icon: TILE_ICONS[t.icon],
        tone: t.tone,
      })),
    [tileConfigs, devices]
  )

  const openDevice = useCallback((device: Device, tab = "device") => {
    setDrawerDeviceId(device.id)
    setDrawerTab(tab)
    setDrawerOpen(true)
  }, [])

  const handleUpdateDevice = useCallback(
    async (id: string, patch: Partial<Device>) => {
      try {
        await updateDevice(id, patch)
        return true
      } catch (err) {
        notify(err instanceof Error ? err.message : "Failed to save device.", "info")
        return false
      }
    },
    [updateDevice, notify]
  )

  const handleAddDevice = useCallback(() => {
    router.push("/stock/new")
  }, [router])

  useEffect(() => {
    const addedDeviceLabel = popNavState<string>(NAV_STATE_KEYS.addedDeviceLabel)
    if (addedDeviceLabel) notify(`${addedDeviceLabel} added to stock.`)
  }, [notify])

  const handleImportFile = useCallback(
    async (file: File) => {
      setImporting(true)
      try {
        let result
        try {
          result = await importDevicesFromWorkbook(file, settings.dataWipeDeadlineDays)
        } catch {
          notify(`Couldn't read ${file.name} — check it's a valid .xlsx file.`, "info")
          return
        }
        if (result.devices.length === 0) {
          notify(`No recognizable stock rows found in ${file.name}.`, "info")
          return
        }
        try {
          const { saved, failed } = await importDevices(result.devices)
          const skippedNote = result.skippedRows ? `, ${result.skippedRows} row${result.skippedRows === 1 ? "" : "s"} skipped` : ""
          const failedNote = failed ? `, ${failed} failed to save` : ""
          notify(
            `Imported ${saved.length} device${saved.length === 1 ? "" : "s"} from ${file.name}${skippedNote}${failedNote}.`,
            failed ? "info" : "success"
          )
        } catch (err) {
          notify(err instanceof Error ? err.message : `Failed to import devices from ${file.name}.`, "info")
        }
      } finally {
        setImporting(false)
      }
    },
    [importDevices, notify]
  )

  const handleExportAll = useCallback(() => {
    exportDevicesToCsv(filteredDevices, "stock-list.csv")
    notify(`Exported ${filteredDevices.length} devices.`)
  }, [filteredDevices, notify])

  const handleExportSelected = useCallback(() => {
    exportDevicesToCsv(selectedDevices, "stock-list-selected.csv")
    notify(`Exported ${selectedDevices.length} selected devices.`)
  }, [selectedDevices, notify])

  const handleBulkDelete = useCallback(async () => {
    const ids = selectedDevices.map((d) => d.id)
    try {
      await removeDevices(ids)
      setRowSelection({})
      notify(`Deleted ${ids.length} device${ids.length === 1 ? "" : "s"}.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete devices.", "info")
    }
  }, [selectedDevices, removeDevices, notify])

  const handleDeleteDevice = useCallback(
    async (device: Device) => {
      if (!window.confirm(`Delete device ${device.sku}? This can't be undone.`)) return
      try {
        await removeDevices([device.id])
        notify(`${device.sku} deleted.`)
      } catch (err) {
        notify(err instanceof Error ? err.message : "Failed to delete device.", "info")
      }
    },
    [removeDevices, notify]
  )

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <StockToolbar
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFiltersChange={setFilters}
        options={filterOptions}
        selectedCount={selectedDevices.length}
        onAddDevice={handleAddDevice}
        onImportFile={handleImportFile}
        importing={importing}
        onExportAll={handleExportAll}
        onExportSelected={handleExportSelected}
        onBulkDelete={handleBulkDelete}
      />

      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-center justify-end">
          <Button variant="ghost" size="sm" onClick={() => setTileManagerOpen(true)}>
            <Settings2 className="size-3.5" /> Customize Tiles
          </Button>
        </div>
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
          onUpdateDevice={handleUpdateDevice}
          onDeleteDevice={handleDeleteDevice}
          rowSelection={rowSelection}
          onRowSelectionChange={setRowSelection}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          density={density}
        />
      </div>

      <DeviceDrawer
        device={drawerDevice}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialTab={drawerTab}
        onUpdateDevice={handleUpdateDevice}
      />

      <TileManagerSheet
        open={tileManagerOpen}
        onOpenChange={setTileManagerOpen}
        tiles={tileConfigs}
        onChange={handleTileConfigsChange}
        devices={devices}
      />

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
