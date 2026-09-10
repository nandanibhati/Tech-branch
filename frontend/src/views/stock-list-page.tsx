"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import type { RowSelectionState, VisibilityState } from "@tanstack/react-table"
import { Settings2 } from "lucide-react"

import { BulkEditSheet } from "@/components/stock/bulk-edit-sheet"
import { DataTable, type Density } from "@/components/stock/data-table"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { StatTileRow, type StatTileData } from "@/components/stock/stat-tiles"
import { StockToolbar } from "@/components/stock/stock-toolbar"
import { TileManagerSheet } from "@/components/stock/tile-manager"
import { Button } from "@/components/ui/button"
import { Toast, type ToastState } from "@/components/ui/toast"
import { exportDevicesToCsv } from "@/lib/csv"
import { useDeviceStore } from "@/lib/device-store"
import { loadStockFilters, loadStockSearch, saveStockFilters, saveStockSearch } from "@/lib/filter-store"
import { importDevicesFromWorkbook } from "@/lib/import-excel"
import { TILE_ICONS } from "@/lib/tile-icons"
import { NAV_STATE_KEYS, popNavState, subscribeNavState } from "@/lib/nav-state"
import { useSettingsStore } from "@/lib/settings-store"
import { loadTileConfigs, saveTileConfigs } from "@/lib/tile-store"
import type { Device } from "@/types/device"
import { EMPTY_FILTERS, type StockFilters } from "@/types/filters"
import {
  computeTileValue,
  formatTileValue,
  OUT_OF_STOCK_STATUSES,
  STOCK_DEFAULT_TILE_CONFIGS,
  tileMetricToFilters,
  type TileConfig,
} from "@/types/tiles"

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
  if (filters.icloudStatus.length && !filters.icloudStatus.includes(device.icloudStatus)) return false
  if (filters.soldTo.length && !(device.soldTo && filters.soldTo.includes(device.soldTo))) return false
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
  const { devices: allDevices, updateDevice, bulkUpdateDevices, removeDevices, importDevices } = useDeviceStore()
  const { settings } = useSettingsStore()
  // Per the client: only sold devices and devices allocated for parts come off this
  // list — devices awaiting/in repair stay visible here too (they also show on the
  // Repair page, but that doesn't remove them from the main stock list). Uses the same
  // OUT_OF_STOCK_STATUSES list the "Devices in Stock" tile is built from, so the tile
  // and this table can never drift out of sync with each other again.
  const devices = useMemo(
    () => allDevices.filter((d) => !OUT_OF_STOCK_STATUSES.includes(d.status)),
    [allDevices]
  )
  // Lazy-inits from EMPTY_FILTERS on the server (and on the client's first render, to match
  // and avoid a hydration mismatch), then syncs from sessionStorage in the mount effect below.
  // Persisting is done in the setFilters/setSearch wrappers rather than a useEffect keyed on
  // the value — same reasoning as handleTileConfigsChange below: a persist-effect would also
  // fire on this mount sync with the stale pre-load closure, clobbering the just-loaded value.
  const [search, setSearchState] = useState("")
  const [filters, setFiltersState] = useState<StockFilters>(EMPTY_FILTERS)

  const setSearch = useCallback((next: string) => {
    setSearchState(next)
    saveStockSearch(next)
  }, [])

  const setFilters = useCallback((next: StockFilters) => {
    setFiltersState(next)
    saveStockFilters(next)
  }, [])

  useEffect(() => {
    setSearchState(loadStockSearch())
    setFiltersState(loadStockFilters())
  }, [])
  const [density, setDensity] = useState<Density>("comfortable")
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [importing, setImporting] = useState(false)
  // wholesaleVisible/wholesalePrice are only useful on the admin Wholesale page (its own
  // DataTable instance shows them) — hidden here by default so they don't crowd an already
  // column-heavy table with something this page has no other use for.
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    wholesaleVisible: false,
    wholesalePrice: false,
  })
  const [toast, setToast] = useState<ToastState | null>(null)
  // Starts from the defaults (matching the server-rendered output), then syncs the
  // real saved config in an effect once we're running in the browser.
  const [tileConfigs, setTileConfigs] = useState<TileConfig[]>(STOCK_DEFAULT_TILE_CONFIGS)
  const [tileManagerOpen, setTileManagerOpen] = useState(false)
  const [bulkEditOpen, setBulkEditOpen] = useState(false)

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
    const applyPresetNavState = () => {
      const presetFilters = popNavState<Partial<StockFilters>>(NAV_STATE_KEYS.presetFilters)
      if (presetFilters) setFilters({ ...EMPTY_FILTERS, ...presetFilters })
      const presetSearch = popNavState<string>(NAV_STATE_KEYS.presetSearch)
      if (presetSearch) setSearch(presetSearch)
    }
    applyPresetNavState()
    return subscribeNavState(applyPresetNavState)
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
      tileConfigs.map((t) => {
        const tileFilters = tileMetricToFilters(t.metric)
        return {
          label: t.label,
          // Must read from allDevices, not the already-filtered `devices` — a status-based
          // tile like "Sold" counts devices *with* status=sold, but `devices` has already
          // excluded every sold device by definition, so computed from `devices` it could
          // only ever show 0 regardless of the real count. "Devices in Stock" still lines
          // up with the table below either way, since its inStock metric excludes the
          // exact same statuses (sold/returned/parts_only) the table itself excludes.
          value: formatTileValue(t.metric, computeTileValue(allDevices, t.metric)),
          icon: TILE_ICONS[t.icon],
          tone: t.tone,
          // A tile targeting a status this table excludes (sold/returned/parts_only) can
          // never show results here no matter what — filtering to it is a dead end, so
          // send that one specifically to where those devices actually live instead of
          // silently returning an empty table.
          onClick:
            t.metric.type === "status" && OUT_OF_STOCK_STATUSES.includes(t.metric.value)
              ? () => router.push("/sales-orders")
              : tileFilters
                ? () => {
                    setFilters({ ...EMPTY_FILTERS, ...tileFilters })
                    setSearch("")
                  }
                : undefined,
        }
      }),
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
          result = await importDevicesFromWorkbook(file, settings.dataWipeDeadlineDays, settings.qcChecklistLabels)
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

  const handleBulkEditApply = useCallback(
    async (patch: Partial<Device>) => {
      const ids = selectedDevices.map((d) => d.id)
      const count = await bulkUpdateDevices(ids, patch)
      setRowSelection({})
      notify(`Updated ${count} device${count === 1 ? "" : "s"}.`)
    },
    [selectedDevices, bulkUpdateDevices, notify]
  )

  const handleBulkDelete = useCallback(async () => {
    const ids = selectedDevices.map((d) => d.id)
    try {
      const { removed, failed } = await removeDevices(ids)
      setRowSelection({})
      if (failed > 0) {
        notify(`Deleted ${removed} device${removed === 1 ? "" : "s"} — ${failed} failed to delete.`, "info")
      } else {
        notify(`Deleted ${removed} device${removed === 1 ? "" : "s"}.`)
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete devices.", "info")
    }
  }, [selectedDevices, removeDevices, notify])

  const handleDeleteDevice = useCallback(
    async (device: Device) => {
      if (!window.confirm(`Delete device ${device.sku}? This can't be undone.`)) return
      try {
        const { failed } = await removeDevices([device.id])
        notify(failed > 0 ? `Failed to delete ${device.sku}.` : `${device.sku} deleted.`, failed > 0 ? "info" : "success")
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
        onBulkEdit={() => setBulkEditOpen(true)}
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

      <BulkEditSheet
        open={bulkEditOpen}
        onOpenChange={setBulkEditOpen}
        selectedCount={selectedDevices.length}
        settings={settings}
        onApply={handleBulkEditApply}
      />

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
