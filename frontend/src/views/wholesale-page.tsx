"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { LogOut, PackageSearch } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/lib/auth-store"
import { wholesaleApi, type WholesaleDevice } from "@/lib/api"

const STATUS_LABEL: Record<string, string> = {
  ready_to_list: "Ready to List",
  listed: "Listed",
}

// Standalone — deliberately outside app-providers.tsx's whole tree (no device/order/settings
// stores mounted here at all). A wholesaler login only ever talks to GET /api/wholesale/devices,
// which the backend restricts to this exact narrow field set (see WholesaleDeviceView) —
// nothing here is a frontend-only filter of a bigger dataset.
export function WholesalePage() {
  const router = useRouter()
  const { user, status, logout } = useAuth()
  const [devices, setDevices] = useState<WholesaleDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")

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
  const filtered = q
    ? devices.filter((d) => [d.sku, d.manufacturer, d.colour].filter(Boolean).join(" ").toLowerCase().includes(q))
    : devices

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

      <div className="mx-auto flex max-w-4xl flex-col gap-5 px-6 py-8">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by SKU, manufacturer, or colour…"
          className="h-10 max-w-sm"
        />

        {error && <p className="text-sm text-danger-600">{error}</p>}

        <div className="overflow-hidden rounded-xl border border-surface-200 bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Manufacturer</TableHead>
                <TableHead>Colour</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    {devices.length === 0 ? "No stock available right now." : "No devices match your search."}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((d) => (
                  <TableRow key={d.sku}>
                    <TableCell className="font-medium text-surface-900">{d.sku}</TableCell>
                    <TableCell>{d.manufacturer}</TableCell>
                    <TableCell>{d.colour}</TableCell>
                    <TableCell>
                      {d.screenGrade || "—"} / {d.bodyGrade || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="brand">{STATUS_LABEL[d.status] ?? d.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
