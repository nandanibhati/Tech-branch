"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { visibleDataWipeStatuses, visibleStatusOptions, visibleWarrantyStatuses } from "@/lib/status-options"
import type { Device } from "@/types/device"
import type { Settings } from "@/types/settings"

type BulkField = "status" | "icloudStatus" | "warranty" | "dataWipeStatus" | "assignedTechnician"

const FIELD_LABELS: Record<BulkField, string> = {
  status: "Status",
  icloudStatus: "iCloud",
  warranty: "Warranty",
  dataWipeStatus: "Data Wipe",
  assignedTechnician: "Assigned Technician",
}

export function BulkEditSheet({
  open,
  onOpenChange,
  selectedCount,
  settings,
  onApply,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedCount: number
  settings: Settings
  onApply: (patch: Partial<Device>) => Promise<void>
}) {
  const [field, setField] = useState<BulkField>("status")
  const [value, setValue] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const changeField = (next: BulkField) => {
    setField(next)
    setValue("")
    setError(null)
  }

  const valueOptions: { value: string; label: string }[] =
    field === "status"
      ? visibleStatusOptions(settings)
      : field === "icloudStatus"
        ? [
            { value: "LOCKED", label: "Locked" },
            { value: "UNLOCKED", label: "Unlocked" },
          ]
        : field === "warranty"
          ? visibleWarrantyStatuses(settings).map((v) => ({ value: v, label: v }))
          : field === "dataWipeStatus"
            ? visibleDataWipeStatuses(settings).map((v) => ({ value: v, label: v }))
            : settings.technicians.map((t) => ({ value: t, label: t }))

  const handleApply = async () => {
    if (!value) {
      setError("Choose a value to apply.")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      // Marking a batch DWP without a date leaves dwfState() unable to tell "done" from
      // "never tracked" — the device drops out of Data Wipe entirely instead of showing as
      // completed, unlike the inline table toggle and the drawer form, which both stamp
      // today's date the same way when flipped to DWP.
      const patch: Partial<Device> =
        field === "dataWipeStatus" && value === "DWP"
          ? { dataWipeStatus: "DWP", dataWipeDate: new Date().toISOString().slice(0, 10) }
          : ({ [field]: value } as Partial<Device>)
      await onApply(patch)
      onOpenChange(false)
      setValue("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update devices.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent widthClassName="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Edit Selected Devices</SheetTitle>
          <SheetDescription>
            Applies one change to all {selectedCount} selected device{selectedCount === 1 ? "" : "s"}.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bulk-edit-field">Field</Label>
            <Select value={field} onValueChange={(v) => changeField(v as BulkField)}>
              <SelectTrigger id="bulk-edit-field" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(FIELD_LABELS) as BulkField[]).map((f) => (
                  <SelectItem key={f} value={f}>{FIELD_LABELS[f]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bulk-edit-value">New value</Label>
            <Select value={value} onValueChange={setValue}>
              <SelectTrigger id="bulk-edit-value" className="w-full"><SelectValue placeholder="Choose a value" /></SelectTrigger>
              <SelectContent>
                {valueOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {field === "assignedTechnician" && valueOptions.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No technicians configured yet — add some in Settings first.
              </p>
            )}
          </div>
          {error && <p className="text-sm text-danger-600">{error}</p>}
        </div>
        <SheetFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={handleApply} disabled={submitting}>
            {submitting ? "Applying…" : `Apply to ${selectedCount}`}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
