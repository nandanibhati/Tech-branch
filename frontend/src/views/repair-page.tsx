"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DeviceImage } from "@/components/stock/device-image"
import { DeviceDrawer } from "@/components/stock/device-drawer"
import { formatDate, formatGBP } from "@/lib/format"
import { useDeviceStore } from "@/lib/device-store"
import { useLiveSearch } from "@/lib/nav-state"
import { useSettingsStore } from "@/lib/settings-store"
import type { Device } from "@/types/device"

// The date a device was sent for repair isn't its own field — it's recorded as the most
// recent entry in repairTimeline (e.g. "Sent to <technician>"), same as everywhere else in
// the app that shows repair history (see device-drawer.tsx's Timeline tab).
function dateSent(device: Device): string | undefined {
  return device.repairTimeline[device.repairTimeline.length - 1]?.date
}

function dateReturned(device: Device): string | undefined {
  return device.repairTimeline[device.repairTimeline.length - 1]?.returnedDate
}

function RepairGroupTable({
  title,
  devices,
  onOpenDevice,
}: {
  title: string
  devices: Device[]
  onOpenDevice: (device: Device) => void
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-surface-900">{title}</h2>
        <span className="text-xs text-muted-foreground">({devices.length})</span>
      </div>
      <div className="overflow-hidden rounded-xl border border-surface-200 bg-card shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">Date Item Given</TableHead>
              <TableHead className="w-24">SKU No</TableHead>
              <TableHead className="w-auto">Model</TableHead>
              <TableHead className="w-48">Issue</TableHead>
              <TableHead className="w-24">Parts Cost</TableHead>
              <TableHead className="w-24">Labour Cost</TableHead>
              <TableHead className="w-24">Total Cost</TableHead>
              <TableHead className="w-32">Date Returned</TableHead>
              <TableHead className="w-56">Further Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {devices.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="py-6 text-center text-muted-foreground">
                  Nothing here right now.
                </TableCell>
              </TableRow>
            )}
            {devices.map((d) => (
              <TableRow key={d.id} className="cursor-pointer" onClick={() => onOpenDevice(d)}>
                <TableCell>{formatDate(dateSent(d))}</TableCell>
                <TableCell>{d.sku}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <DeviceImage manufacturer={d.manufacturer} className="size-7 shrink-0" />
                    <span className="font-medium text-surface-900">{d.manufacturer} {d.model}</span>
                  </div>
                </TableCell>
                <TableCell className="text-surface-600">{d.faultIdentified || d.faultMentioned || "—"}</TableCell>
                <TableCell>{d.repairPartsCost ? formatGBP(d.repairPartsCost) : "—"}</TableCell>
                <TableCell>{d.repairLabourCost ? formatGBP(d.repairLabourCost) : "—"}</TableCell>
                <TableCell className="font-medium text-surface-900">
                  {d.repairPartsCost + d.repairLabourCost ? formatGBP(d.repairPartsCost + d.repairLabourCost) : "—"}
                </TableCell>
                <TableCell className="text-surface-500">{formatDate(dateReturned(d))}</TableCell>
                <TableCell className="text-surface-500">{d.furtherNotes || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export function RepairPage() {
  const { devices, updateDevice } = useDeviceStore()
  const { settings } = useSettingsStore()
  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [search, setSearch] = useLiveSearch()

  // "awaiting_repair" (identified as needing repair, not yet picked up) and "in_repair"
  // (actively with a technician) are both part of the repair backlog — showing only
  // in_repair left every device that hadn't been explicitly started invisible here,
  // even though Stock List already hides both statuses (they've left the sellable list).
  const inRepair = useMemo(() => {
    const backlog = devices.filter((d) => d.status === "in_repair" || d.status === "awaiting_repair")
    const q = search.trim().toLowerCase()
    if (!q) return backlog
    return backlog.filter((d) =>
      [d.manufacturer, d.model, d.imei, d.sku].filter(Boolean).join(" ").toLowerCase().includes(q)
    )
  }, [devices, search])

  const groups = useMemo(() => {
    const byTechnician = new Map<string, Device[]>()
    const awaiting: Device[] = []
    const internal: Device[] = []
    for (const d of inRepair) {
      // A technician assignment always wins, regardless of status — a device that's
      // "awaiting_repair" but already handed to someone belongs in their queue, not the
      // generic buckets. Only once nobody's assigned does status decide: "awaiting_repair"
      // (not yet picked up) goes to its own section, "in_repair" falls back to Internal.
      // A status change alone should never silently move a device between sections.
      if (d.assignedTechnician) {
        const list = byTechnician.get(d.assignedTechnician) ?? []
        list.push(d)
        byTechnician.set(d.assignedTechnician, list)
      } else if (d.status === "awaiting_repair") {
        awaiting.push(d)
      } else {
        internal.push(d)
      }
    }
    const sortByDate = (a: Device, b: Device) => (dateSent(b) ?? "").localeCompare(dateSent(a) ?? "")
    awaiting.sort(sortByDate)
    internal.sort(sortByDate)
    for (const list of byTechnician.values()) list.sort(sortByDate)

    // Every configured technician gets a section even when empty, matching the shop's
    // original tracking sheet (one block per repair guy, ready to fill in) — plus any
    // technician name in use that isn't in Settings anymore (renamed/removed).
    const technicianNames = new Set(settings.technicians)
    for (const name of byTechnician.keys()) technicianNames.add(name)

    return {
      awaiting,
      internal,
      technicians: [...technicianNames].map((name) => ({ name, devices: byTechnician.get(name) ?? [] })),
    }
  }, [inRepair, settings.technicians])

  const totalCost = inRepair.reduce((sum, d) => sum + d.repairPartsCost + d.repairLabourCost, 0)

  const drawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) ?? null,
    [devices, drawerDeviceId]
  )

  const openDevice = (device: Device) => {
    setDrawerDeviceId(device.id)
    setDrawerOpen(true)
  }

  const handleUpdateDevice = async (id: string, patch: Partial<Device>) => {
    try {
      await updateDevice(id, patch)
      return true
    } catch (err) {
      console.error("Failed to update device:", err)
      return false
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-6 p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Repair</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {inRepair.length} device{inRepair.length === 1 ? "" : "s"} currently out for repair.
            {totalCost > 0 && ` ${formatGBP(totalCost)} in repair costs so far.`}
          </p>
        </div>

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-surface-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by model, IMEI, or SKU…"
            className="h-9 pl-9"
          />
        </div>

        <RepairGroupTable title="Awaiting Repair" devices={groups.awaiting} onOpenDevice={openDevice} />

        <RepairGroupTable title="Internal Repairs" devices={groups.internal} onOpenDevice={openDevice} />

        {groups.technicians.map(({ name, devices: list }) => (
          <RepairGroupTable key={name} title={name} devices={list} onOpenDevice={openDevice} />
        ))}
      </div>

      <DeviceDrawer
        device={drawerDevice}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        initialTab="repair"
        onUpdateDevice={handleUpdateDevice}
      />
    </div>
  )
}
