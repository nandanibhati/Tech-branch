"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  type SortingState,
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, Download, LogOut, PackageSearch } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { exportRowsToCsv } from "@/lib/csv"
import { cn } from "@/lib/utils"
import { formatGBP } from "@/lib/format"
import { useAuth } from "@/lib/auth-store"
import { wholesaleApi, type WholesaleDevice } from "@/lib/api"

const CSV_HEADERS = [
  "SKU",
  "IMEI",
  "Manufacturer",
  "Model",
  "Capacity",
  "Colour",
  "Battery Health",
  "Quantity",
  "Grade",
  "Price",
  "Further Notes",
]

function toCsvRow(d: WholesaleDevice): (string | number)[] {
  return [
    d.sku,
    d.imei,
    d.manufacturer,
    d.model,
    d.capacity,
    d.colour,
    d.batteryHealth !== null ? `${d.batteryHealth}%` : "Not tested",
    d.quantity,
    `${d.screenGrade || "—"}/${d.bodyGrade || "—"}`,
    d.wholesalePrice !== null ? d.wholesalePrice.toFixed(2) : "",
    d.furtherNotes || "",
  ]
}

const columnHelper = createColumnHelper<WholesaleDevice>()

// Explicit sizes matter here — the base Table component is table-fixed (see
// components/ui/table.tsx), so without a size per column the browser just divides the
// width evenly across all of them regardless of content, which is what made every text
// column truncate into "SAMSU…"/"Unspeci…" no matter how wide the screen was.
const COLUMNS = [
  columnHelper.accessor("sku", {
    header: "SKU",
    size: 100,
    cell: (info) => <span className="font-semibold text-brand-700">{info.getValue()}</span>,
  }),
  columnHelper.accessor("imei", { header: "IMEI", size: 140, cell: (info) => <span className="font-mono text-xs">{info.getValue()}</span> }),
  columnHelper.accessor("manufacturer", { header: "Manufacturer", size: 130 }),
  columnHelper.accessor("model", {
    header: "Model",
    size: 260,
    // Wraps instead of truncating — some model strings ("SM-S928B/DS S24 ULTRA 256GB") run
    // long enough that no reasonable fixed width avoids clipping them otherwise.
    cell: (info) => <span className="whitespace-normal">{info.getValue()}</span>,
  }),
  columnHelper.accessor("capacity", { header: "Capacity", size: 100 }),
  columnHelper.accessor("colour", { header: "Colour", size: 130 }),
  columnHelper.accessor("batteryHealth", {
    header: "Battery Health",
    size: 130,
    cell: (info) => (info.getValue() !== null ? `${info.getValue()}%` : "Not tested"),
  }),
  columnHelper.accessor("quantity", { header: "Quantity", size: 90 }),
  columnHelper.display({
    id: "grade",
    header: "Grade",
    size: 90,
    cell: ({ row }) => `${row.original.screenGrade || "—"} / ${row.original.bodyGrade || "—"}`,
  }),
  columnHelper.accessor("wholesalePrice", {
    header: "Price",
    size: 110,
    cell: (info) => (info.getValue() !== null ? formatGBP(info.getValue()!) : "—"),
  }),
  columnHelper.accessor("furtherNotes", {
    header: "Further Notes",
    size: 240,
    // Wraps like Model — notes are free text from staff and can run long.
    cell: (info) => <span className="whitespace-normal text-surface-600">{info.getValue() || "—"}</span>,
  }),
]

// Standalone — deliberately outside app-providers.tsx's whole tree (no device/order/settings
// stores mounted here at all). A wholesaler login only ever talks to GET /api/wholesale/devices,
// which the backend restricts to this exact narrow field set (see WholesaleDeviceView) —
// nothing here is a frontend-only filter of a bigger dataset. The table styling matches the
// admin Stock List's (sortable headers, same look) even though the underlying data and columns
// are a completely separate, much narrower type — no fault/cost/status fields to accidentally
// carry over just by sharing a component.
export function WholesalePage() {
  const router = useRouter()
  const { user, status, logout } = useAuth()
  const [devices, setDevices] = useState<WholesaleDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [sorting, setSorting] = useState<SortingState>([])

  useEffect(() => {
    if (status !== "ready") return
    if (!user || user.role !== "wholesaler") {
      router.replace("/login")
      return
    }
    wholesaleApi
      .listDevices()
      .then(setDevices)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load stock."))
      .finally(() => setLoading(false))
  }, [status, user, router])

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const q = search.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      q
        ? devices.filter((d) =>
            [d.sku, d.manufacturer, d.model, d.colour].filter(Boolean).join(" ").toLowerCase().includes(q)
          )
        : devices,
    [devices, q]
  )

  const table = useReactTable({
    data: filtered,
    columns: COLUMNS,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const handleExport = () => {
    exportRowsToCsv(CSV_HEADERS, filtered.map(toCsvRow), "available-stock.csv")
  }

  if (status === "loading" || loading) {
    return <div className="flex h-dvh items-center justify-center text-sm text-muted-foreground">Loading…</div>
  }

  return (
    <div className="min-h-dvh bg-surface-50">
      <header className="flex h-16 items-center justify-between border-b border-surface-200 bg-card px-6">
        <div className="flex items-center gap-2">
          <PackageSearch className="size-5 text-brand-600" />
          <h1 className="text-lg font-semibold text-surface-900">Available Stock</h1>
        </div>
        <Button variant="secondary" size="sm" onClick={handleLogout}>
          <LogOut className="size-3.5" /> Log out
        </Button>
      </header>

      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-center justify-between gap-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU, manufacturer, model, or colour…"
            className="h-10 max-w-sm"
          />
          <Button variant="secondary" size="sm" onClick={handleExport} disabled={filtered.length === 0}>
            <Download className="size-3.5" /> Export
          </Button>
        </div>

        {error && <p className="text-sm text-danger-600">{error}</p>}

        <div className="flex flex-col overflow-hidden rounded-xl border border-surface-200 bg-card shadow-soft">
          <div className="thin-scrollbar overflow-auto">
            <Table style={{ width: table.getTotalSize(), minWidth: "100%" }}>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id} className="hover:bg-transparent">
                    {headerGroup.headers.map((header) => {
                      const canSort = header.column.getCanSort()
                      const sortDir = header.column.getIsSorted()
                      return (
                        <TableHead key={header.id} className="select-none" style={{ width: header.getSize() }}>
                          {canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className={cn("flex cursor-pointer items-center gap-1 hover:text-surface-700")}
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
                            flexRender(header.column.columnDef.header, header.getContext())
                          )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={COLUMNS.length} className="py-16 text-center text-muted-foreground">
                      {devices.length === 0 ? "No stock available right now." : "No devices match your search."}
                    </TableCell>
                  </TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            "py-2.5",
                            (cell.column.id === "model" || cell.column.id === "furtherNotes") &&
                              "overflow-visible text-clip whitespace-normal"
                          )}
                          style={{ width: cell.column.getSize() }}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  )
}
