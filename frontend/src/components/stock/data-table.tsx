import { useEffect, useMemo, useState } from "react"
import {
  type ColumnSizingState,
  type OnChangeFn,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Columns3 } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { buildColumns } from "@/components/stock/columns"
import { loadStockPage, saveStockPage } from "@/lib/filter-store"
import { useSettingsStore } from "@/lib/settings-store"
import { useMediaQuery } from "@/lib/use-media-query"
import type { Device } from "@/types/device"

const PINNED_LEFT = ["select", "sku", "imei"]
// On phones, pinning all three eats ~310px of a ~390px screen, leaving almost nothing
// to actually see while scrolling — pin only the checkbox + SKU so there's still an
// anchor column (avoids the "everything drifts together, nothing stays put" feeling of
// no pinning at all) without swallowing most of the viewport.
const PINNED_LEFT_NARROW = ["select", "sku"]

export type Density = "comfortable" | "compact"

interface DataTableProps {
  data: Device[]
  onOpenDevice: (device: Device, tab?: string) => void
  onUpdateDevice: (id: string, patch: Partial<Device>) => void
  onDeleteDevice: (device: Device) => void
  rowSelection: RowSelectionState
  onRowSelectionChange: OnChangeFn<RowSelectionState>
  columnVisibility: VisibilityState
  onColumnVisibilityChange: OnChangeFn<VisibilityState>
  density: Density
}

export function ColumnVisibilityMenu({
  columns,
}: {
  columns: { id: string; label: string; visible: boolean; toggle: () => void }[]
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm">
          <Columns3 className="size-4" /> Columns
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto thin-scrollbar">
        <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {columns.map((c) => (
          <DropdownMenuCheckboxItem
            key={c.id}
            checked={c.visible}
            onCheckedChange={() => c.toggle()}
            onSelect={(e) => e.preventDefault()}
          >
            {c.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function useStockTable({
  data,
  onOpenDevice,
  onUpdateDevice,
  onDeleteDevice,
  rowSelection,
  onRowSelectionChange,
  columnVisibility,
  onColumnVisibilityChange,
}: DataTableProps) {
  const { settings } = useSettingsStore()
  const columns = useMemo(
    () => buildColumns(onOpenDevice, onUpdateDevice, onDeleteDevice, settings),
    [onOpenDevice, onUpdateDevice, onDeleteDevice, settings]
  )
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>({})
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 })
  // Lazy-inits to page 1 on the server (and the client's first render, to match and avoid
  // a hydration mismatch) — same reasoning as stock-list-page.tsx's search/filters — then
  // syncs the real saved page in an effect. Without this, navigating away (e.g. to Repair)
  // and back unmounted/remounted this component, snapping back to page 1 every time even
  // mid-scroll through a long list.
  useEffect(() => {
    const savedPage = loadStockPage()
    if (savedPage > 0) setPagination((prev) => ({ ...prev, pageIndex: savedPage }))
  }, [])
  const handlePaginationChange: OnChangeFn<PaginationState> = (updater) => {
    setPagination((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater
      saveStockPage(next.pageIndex)
      return next
    })
  }
  // Pinned columns (checkbox + SKU + IMEI) eat ~310px, which is most of a phone's
  // viewport — below the desktop breakpoint the whole row scrolls together instead so
  // there's actually room left to see the rest of the columns.
  const isNarrowScreen = useMediaQuery("(max-width: 1023px)")

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      rowSelection,
      columnVisibility,
      columnSizing,
      columnPinning: { left: isNarrowScreen ? PINNED_LEFT_NARROW : PINNED_LEFT },
      pagination,
    },
    getRowId: (row) => row.id,
    onSortingChange: setSorting,
    onRowSelectionChange,
    onColumnVisibilityChange,
    onColumnSizingChange: setColumnSizing,
    onPaginationChange: handlePaginationChange,
    columnResizeMode: "onChange",
    enableColumnResizing: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Without this, TanStack Table snaps back to page 1 any time `data` gets a new
    // array reference — which happens on every single-row edit (device-store.tsx's
    // updateDevice always rebuilds the array), even when the edited row stays in place.
    autoResetPageIndex: false,
  })

  return table
}

export function DataTable(props: DataTableProps) {
  const table = useStockTable(props)
  const { density, onOpenDevice } = props

  const cellPad = density === "compact" ? "py-1.5" : "py-2.5"
  const headPad = density === "compact" ? "h-8" : "h-10"

  const toggleableColumns = table
    .getAllLeafColumns()
    .filter((c) => c.id !== "select" && c.id !== "actions")
    .map((c) => ({
      id: c.id,
      label: typeof c.columnDef.header === "string" ? c.columnDef.header : c.id,
      visible: c.getIsVisible(),
      toggle: () => c.toggleVisibility(),
    }))

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-surface-200 bg-card shadow-soft">
      <div className="flex items-center justify-end border-b border-surface-200 px-3 py-2">
        <ColumnVisibilityMenu columns={toggleableColumns} />
      </div>
      <div className="thin-scrollbar max-h-[calc(100dvh-260px)] overflow-auto">
        <Table style={{ width: table.getTotalSize(), minWidth: "100%" }}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const pinned = header.column.getIsPinned()
                  const canSort = header.column.getCanSort()
                  const sortDir = header.column.getIsSorted()
                  return (
                    <TableHead
                      key={header.id}
                      className={cn(
                        headPad,
                        "relative select-none",
                        pinned && "sticky z-30 bg-surface-50",
                        pinned === "left" &&
                          header.column.id === "imei" &&
                          "shadow-[2px_0_0_0_rgba(28,26,43,0.06)]"
                      )}
                      style={{
                        width: header.getSize(),
                        left: pinned === "left" ? header.column.getStart("left") : undefined,
                      }}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="flex cursor-pointer items-center gap-1 hover:text-surface-700"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sortDir === "asc" ? (
                            <ArrowUp className="size-3" />
                          ) : sortDir === "desc" ? (
                            <ArrowDown className="size-3" />
                          ) : (
                            <ArrowUpDown className="size-3 opacity-30" />
                          )}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </div>
                      )}
                      {header.column.getCanResize() && (
                        <div
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          className="absolute top-0 right-0 h-full w-1.5 cursor-col-resize touch-none select-none hover:bg-brand-300 active:bg-brand-500"
                        />
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={table.getAllLeafColumns().length} className="py-16 text-center text-muted-foreground">
                  No devices match your filters.
                </TableCell>
              </TableRow>
            )}
            {table.getRowModel().rows.map((row) => {
              const selected = row.getIsSelected()
              return (
                <TableRow
                  key={row.id}
                  data-state={selected ? "selected" : undefined}
                  className="group/row cursor-pointer"
                  onClick={() => onOpenDevice(row.original, "device")}
                >
                  {row.getVisibleCells().map((cell) => {
                    const pinned = cell.column.getIsPinned()
                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          cellPad,
                          pinned &&
                            cn(
                              "sticky z-10",
                              selected ? "bg-brand-50" : "bg-card group-hover/row:bg-brand-50/40"
                            ),
                          pinned === "left" &&
                            cell.column.id === "imei" &&
                            "shadow-[2px_0_0_0_rgba(28,26,43,0.06)]"
                        )}
                        style={{
                          width: cell.column.getSize(),
                          left: pinned === "left" ? cell.column.getStart("left") : undefined,
                        }}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    )
                  })}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <PaginationBar table={table} />
    </div>
  )
}

function PaginationBar({ table }: { table: ReturnType<typeof useStockTable> }) {
  const { pageIndex, pageSize } = table.getState().pagination
  const total = table.getFilteredRowModel().rows.length
  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(total, (pageIndex + 1) * pageSize)

  return (
    <div className="flex flex-col gap-2 border-t border-surface-200 bg-surface-50/60 px-4 py-2.5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <span>
        Showing <span className="font-medium text-foreground">{from}–{to}</span> of{" "}
        <span className="font-medium text-foreground">{total}</span> devices
      </span>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs">Rows per page</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => table.setPageSize(Number(v))}
          >
            <SelectTrigger size="sm" className="h-7 w-16">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 25, 50, 100].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="min-w-16 text-center text-xs">
            Page {pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
