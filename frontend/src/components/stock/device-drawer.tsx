import { useEffect, useRef, useState } from "react"
import {
  Calendar,
  Check,
  Circle,
  ExternalLink,
  Package,
  Pencil,
  Trash2,
  Truck,
  Wrench,
  X,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { formatDate, formatGBP } from "@/lib/format"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DeviceImage } from "@/components/stock/device-image"
import {
  DataWipeBadge,
  GradeBadge,
  ICloudBadge,
  StatusChip,
  WarrantyBadge,
} from "@/components/stock/device-badges"
import { addDaysFromToday, dwfState } from "@/lib/dwf"
import { useSettingsStore } from "@/lib/settings-store"
import {
  statusLabel,
  visibleDataWipeStatuses,
  visibleGrades,
  visibleStatuses,
  visibleWarrantyStatuses,
} from "@/lib/status-options"
import {
  type DataWipeStatus,
  type Device,
  type DeviceStatus,
  type GradeLetter,
  type ICloudStatus,
  type QcChecklistItem,
  type RepairTimelineEvent,
  type SoldToChannel,
  type WarrantyStatus,
} from "@/types/device"

interface EditableFields {
  // Overview
  manufacturer: string
  model: string
  capacity: string
  colour: string
  batteryHealth: string
  purchasePrice: string
  supplier: string
  purchaseDate: string
  enteredBy: string
  faultMentioned: string
  faultIdentified: string
  furtherNotes: string
  dataWipeStatus: DataWipeStatus
  dataWipeDeadline: string
  dataWipeDate: string
  dataWipeNotes: string
  status: DeviceStatus
  icloudStatus: ICloudStatus
  warranty: WarrantyStatus
  // Repair
  assignedTechnician: string
  repairPartsCost: string
  repairLabourCost: string
  partsUsed: string
  dateItemGiven: string
  dateReturned: string
  repairIssue: string
  repairNotes: string
  // QC
  gradeScreen: GradeLetter
  gradeBody: GradeLetter
  qcResult: "Pass" | "Fail" | "Pending"
  qcChecklist: QcChecklistItem[]
  qcNotes: string
  // Sales
  ebayListingId: string
  dateSold: string
  salePrice: string
  soldTo: SoldToChannel | ""
  customerName: string
  trackingNumber: string
  returnDetails: string
}

function formFromDevice(device: Device): EditableFields {
  return {
    manufacturer: device.manufacturer,
    model: device.model,
    capacity: device.capacity,
    colour: device.colour,
    batteryHealth: device.batteryHealth !== undefined ? String(device.batteryHealth) : "",
    purchasePrice: String(device.purchasePrice),
    supplier: device.supplier,
    purchaseDate: device.purchaseDate,
    enteredBy: device.enteredBy ?? "",
    faultMentioned: device.faultMentioned,
    faultIdentified: device.faultIdentified,
    furtherNotes: device.furtherNotes,
    dataWipeStatus: device.dataWipeStatus,
    dataWipeDeadline: device.dataWipeDeadline ?? "",
    dataWipeDate: device.dataWipeDate ?? "",
    dataWipeNotes: device.dataWipeNotes ?? "",
    status: device.status,
    icloudStatus: device.icloudStatus,
    warranty: device.warranty,
    assignedTechnician: device.assignedTechnician ?? "",
    repairPartsCost: String(device.repairPartsCost),
    repairLabourCost: String(device.repairLabourCost),
    partsUsed: device.partsUsed.join("\n"),
    // Transient — logging a new repair event, not derived from the device itself.
    dateItemGiven: "",
    dateReturned: "",
    repairIssue: "",
    repairNotes: "",
    gradeScreen: device.grade.screen,
    gradeBody: device.grade.body,
    qcResult: device.qcResult,
    qcChecklist: device.qcChecklist,
    qcNotes: device.qcNotes ?? "",
    ebayListingId: device.ebayListingId ?? "",
    dateSold: device.dateSold ?? "",
    salePrice: device.salePrice !== undefined ? String(device.salePrice) : "",
    soldTo: device.soldTo ?? "",
    customerName: device.customerName ?? "",
    trackingNumber: device.trackingNumber ?? "",
    returnDetails: device.returnDetails ?? "",
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-medium tracking-wide text-surface-400 uppercase">{label}</span>
      <div className="text-sm text-surface-800">{children}</div>
    </div>
  )
}

function EditField({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={htmlFor} className="text-[11px] font-medium tracking-wide text-surface-400 uppercase">
        {label}
      </Label>
      {children}
    </div>
  )
}

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <h3 className="text-sm font-semibold text-surface-900">{title}</h3>
      <div className="h-px flex-1 bg-surface-200" />
    </div>
  )
}

type FormChange = <K extends keyof EditableFields>(key: K, value: EditableFields[K]) => void

function OverviewTab({
  device,
  editMode,
  form,
  onFormChange,
}: {
  device: Device
  editMode: boolean
  form: EditableFields | null
  onFormChange: FormChange
}) {
  const { settings } = useSettingsStore()
  if (editMode && form) {
    return (
      <div className="flex flex-col gap-6 px-6 py-5">
        <div>
          <SectionHeading title="Device Information" />
          <div className="flex gap-4">
            <DeviceImage manufacturer={device.manufacturer} className="size-24 shrink-0" />
            <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3">
              <Field label="IMEI">
                <span className="font-mono">{device.imei}</span>
              </Field>
              <Field label="SKU">{device.sku}</Field>
              <EditField label="Manufacturer" htmlFor="edit-manufacturer">
                <Input
                  id="edit-manufacturer"
                  value={form.manufacturer}
                  onChange={(e) => onFormChange("manufacturer", e.target.value)}
                />
              </EditField>
              <EditField label="Model" htmlFor="edit-model">
                <Input id="edit-model" value={form.model} onChange={(e) => onFormChange("model", e.target.value)} />
              </EditField>
              <EditField label="Storage" htmlFor="edit-capacity">
                <Input id="edit-capacity" value={form.capacity} onChange={(e) => onFormChange("capacity", e.target.value)} />
              </EditField>
              <EditField label="Colour" htmlFor="edit-colour">
                <Input id="edit-colour" value={form.colour} onChange={(e) => onFormChange("colour", e.target.value)} />
              </EditField>
              <EditField label="Battery Health" htmlFor="edit-battery">
                <Input
                  id="edit-battery"
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Not tested"
                  value={form.batteryHealth}
                  onChange={(e) => onFormChange("batteryHealth", e.target.value)}
                />
              </EditField>
              <EditField label="Purchase Price" htmlFor="edit-price">
                <Input
                  id="edit-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.purchasePrice}
                  onChange={(e) => onFormChange("purchasePrice", e.target.value)}
                />
              </EditField>
              <EditField label="Supplier" htmlFor="edit-supplier">
                <Input id="edit-supplier" value={form.supplier} onChange={(e) => onFormChange("supplier", e.target.value)} />
              </EditField>
              <EditField label="Purchase Date" htmlFor="edit-purchase-date">
                <Input
                  id="edit-purchase-date"
                  type="date"
                  value={form.purchaseDate}
                  onChange={(e) => onFormChange("purchaseDate", e.target.value)}
                />
              </EditField>
              <EditField label="Entered By" htmlFor="edit-entered-by">
                <Input
                  id="edit-entered-by"
                  value={form.enteredBy}
                  onChange={(e) => onFormChange("enteredBy", e.target.value)}
                />
              </EditField>
            </div>
          </div>
        </div>

        <div>
          <SectionHeading title="Inspection" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <EditField label="Fault Mentioned" htmlFor="edit-fault-mentioned">
              <Input
                id="edit-fault-mentioned"
                value={form.faultMentioned}
                onChange={(e) => onFormChange("faultMentioned", e.target.value)}
              />
            </EditField>
            <EditField label="Fault Identified" htmlFor="edit-fault-identified">
              <Input
                id="edit-fault-identified"
                value={form.faultIdentified}
                onChange={(e) => onFormChange("faultIdentified", e.target.value)}
              />
            </EditField>
            <div className="col-span-2">
              <EditField label="Notes" htmlFor="edit-notes">
                <Textarea
                  id="edit-notes"
                  value={form.furtherNotes}
                  onChange={(e) => onFormChange("furtherNotes", e.target.value)}
                />
              </EditField>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <EditField label="Data Wipe" htmlFor="edit-dwp">
            <Select
              value={form.dataWipeStatus}
              onValueChange={(v) => {
                onFormChange("dataWipeStatus", v as DataWipeStatus)
                if (v === "DWF" && !form.dataWipeDeadline) {
                  onFormChange("dataWipeDeadline", addDaysFromToday(settings.dataWipeDeadlineDays))
                }
                if (v === "DWP" && !form.dataWipeDate) {
                  onFormChange("dataWipeDate", new Date().toISOString().slice(0, 10))
                }
              }}
            >
              <SelectTrigger id="edit-dwp" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {visibleDataWipeStatuses(settings).map((v) => (
                  <SelectItem key={v} value={v}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </EditField>
          {form.dataWipeStatus === "DWF" && (
            <EditField label="Wipe Deadline" htmlFor="edit-dwp-deadline">
              <Input
                id="edit-dwp-deadline"
                type="date"
                value={form.dataWipeDeadline}
                onChange={(e) => onFormChange("dataWipeDeadline", e.target.value)}
              />
            </EditField>
          )}
          {form.dataWipeStatus === "DWP" && (
            <EditField label="Wiped On" htmlFor="edit-dwp-date">
              <Input
                id="edit-dwp-date"
                type="date"
                value={form.dataWipeDate}
                onChange={(e) => onFormChange("dataWipeDate", e.target.value)}
              />
            </EditField>
          )}
          {form.dataWipeStatus === "DWP" && (
            <div className="col-span-2 sm:col-span-4">
              <EditField label="Data Wiped (what was on the phone)" htmlFor="edit-dwp-notes">
                <Textarea
                  id="edit-dwp-notes"
                  value={form.dataWipeNotes}
                  onChange={(e) => onFormChange("dataWipeNotes", e.target.value)}
                  placeholder="e.g. Contacts, photos, WhatsApp, Google account signed out"
                />
              </EditField>
            </div>
          )}
          <EditField label="Status" htmlFor="edit-status">
            <Select value={form.status} onValueChange={(v) => onFormChange("status", v as DeviceStatus)}>
              <SelectTrigger id="edit-status" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {visibleStatuses(settings).map((value) => (
                  <SelectItem key={value} value={value}>{statusLabel(settings, value)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </EditField>
          <EditField label="iCloud" htmlFor="edit-icloud">
            <Select value={form.icloudStatus} onValueChange={(v) => onFormChange("icloudStatus", v as ICloudStatus)}>
              <SelectTrigger id="edit-icloud" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="LOCKED">Locked</SelectItem>
                <SelectItem value="UNLOCKED">Unlocked</SelectItem>
              </SelectContent>
            </Select>
          </EditField>
          <EditField label="Warranty" htmlFor="edit-warranty">
            <Select value={form.warranty} onValueChange={(v) => onFormChange("warranty", v as WarrantyStatus)}>
              <SelectTrigger id="edit-warranty" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {visibleWarrantyStatuses(settings).map((v) => (
                  <SelectItem key={v} value={v}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </EditField>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 px-6 py-5">
      <div>
        <SectionHeading title="Device Information" />
        <div className="flex gap-4">
          <DeviceImage manufacturer={device.manufacturer} className="size-24 shrink-0" />
          <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3">
            <Field label="IMEI">
              <span className="font-mono">{device.imei}</span>
            </Field>
            <Field label="SKU">{device.sku}</Field>
            <Field label="Manufacturer">{device.manufacturer}</Field>
            <Field label="Model">{device.model}</Field>
            <Field label="Storage">{device.capacity.toUpperCase()}</Field>
            <Field label="Colour">{device.colour}</Field>
            <Field label="Battery Health">
              {device.batteryHealth !== undefined ? `${device.batteryHealth}%` : "Not tested"}
            </Field>
            <Field label="Purchase Price">{formatGBP(device.purchasePrice)}</Field>
            <Field label="Supplier">{device.supplier}</Field>
            <Field label="Purchase Date">{formatDate(device.purchaseDate)}</Field>
            <Field label="Entered By">{device.enteredBy || "—"}</Field>
          </div>
        </div>
      </div>

      <div>
        <SectionHeading title="Inspection" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field label="Fault Mentioned">{device.faultMentioned || "—"}</Field>
          <Field label="Fault Identified">{device.faultIdentified || "—"}</Field>
          <div className="col-span-2">
            <Field label="Notes">{device.furtherNotes || "—"}</Field>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <DataWipeBadge status={device.dataWipeStatus} />
        {device.dataWipeStatus === "DWF" && device.dataWipeDeadline && (
          <Badge variant={dwfState(device) === "overdue" ? "danger" : "warning"} className="rounded-full">
            {dwfState(device) === "overdue" ? "Wipe overdue" : `Wipe by ${formatDate(device.dataWipeDeadline)}`}
          </Badge>
        )}
        {device.dataWipeStatus === "DWP" && device.dataWipeDate && (
          <Badge variant="success" className="rounded-full">
            Wiped {formatDate(device.dataWipeDate)}
          </Badge>
        )}
        <StatusChip status={device.status} />
        <ICloudBadge status={device.icloudStatus} />
        <WarrantyBadge status={device.warranty} />
      </div>
      {device.dataWipeStatus === "DWP" && device.dataWipeNotes && (
        <Field label="Data Wiped">{device.dataWipeNotes}</Field>
      )}
    </div>
  )
}

function RepairTab({
  device,
  editMode,
  form,
  onFormChange,
  onRemoveTimelineEvent,
  onEditTimelineEvent,
}: {
  device: Device
  editMode: boolean
  form: EditableFields | null
  onFormChange: FormChange
  onRemoveTimelineEvent: (eventId: string) => void
  onEditTimelineEvent: (eventId: string, patch: Partial<RepairTimelineEvent>) => void
}) {
  const { settings } = useSettingsStore()
  const [editingEventId, setEditingEventId] = useState<string | null>(null)
  const [eventForm, setEventForm] = useState<{ date: string; label: string; note: string; cost: string }>({
    date: "",
    label: "",
    note: "",
    cost: "",
  })

  const startEditEvent = (event: RepairTimelineEvent) => {
    setEditingEventId(event.id)
    setEventForm({
      date: event.date?.slice(0, 10) ?? "",
      label: event.label,
      note: event.note ?? "",
      cost: event.cost !== undefined ? String(event.cost) : "",
    })
  }

  const saveEditEvent = () => {
    if (!editingEventId) return
    onEditTimelineEvent(editingEventId, {
      date: eventForm.date || undefined,
      label: eventForm.label.trim() || "Repair",
      note: eventForm.note.trim() || undefined,
      cost: eventForm.cost.trim() ? Number(eventForm.cost) : undefined,
    })
    setEditingEventId(null)
  }

  return (
    <div className="flex flex-col gap-6 px-6 py-5">
      <div>
        <SectionHeading title="Repair" />
        {editMode && form ? (
          <div className="grid grid-cols-3 gap-x-4 gap-y-3">
            <EditField label="Repair Guy / Technician" htmlFor="edit-technician">
              {/* "Internal Repair" is a real, explicit option here (not just placeholder text
                  for an empty selection) so recording an internal repair doesn't depend on a
                  user guessing that leaving this blank means something specific.
                  "Technician Unassigned" is a distinct action, not just another way to clear
                  the field — per the client, a device with 2-3 issues where one technician
                  only fixed one needs to go straight back to the Awaiting Repair queue for the
                  next person, not sit as if it's finished. It clears the technician *and*
                  forces Status to Awaiting Repair in the same pick, so staff don't also have
                  to remember to flip Status by hand on the Overview tab. */}
              <Select
                value={form.assignedTechnician || "internal"}
                onValueChange={(v) => {
                  if (v === "unassigned") {
                    onFormChange("assignedTechnician", "")
                    onFormChange("status", "awaiting_repair")
                  } else {
                    onFormChange("assignedTechnician", v === "internal" ? "" : v)
                  }
                }}
              >
                <SelectTrigger id="edit-technician" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Technician Unassigned</SelectItem>
                  <SelectItem value="internal">Internal Repair</SelectItem>
                  {/* A device already assigned to a technician who's since been removed from
                      Settings still needs its own name in the list — otherwise the Select
                      can't match the current value and silently shows blank instead of who
                      it's actually assigned to. */}
                  {(settings.technicians.includes(form.assignedTechnician)
                    ? settings.technicians
                    : [form.assignedTechnician, ...settings.technicians].filter(Boolean)
                  ).map((name) => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </EditField>
            <EditField label="Date Item Given" htmlFor="edit-date-item-given">
              <Input
                id="edit-date-item-given"
                type="date"
                value={form.dateItemGiven}
                onChange={(e) => onFormChange("dateItemGiven", e.target.value)}
              />
            </EditField>
            <EditField label="Date Returned" htmlFor="edit-date-returned">
              <Input
                id="edit-date-returned"
                type="date"
                value={form.dateReturned}
                onChange={(e) => onFormChange("dateReturned", e.target.value)}
              />
            </EditField>
            <div className="col-span-3">
              <EditField label="Issue" htmlFor="edit-repair-issue">
                <Input
                  id="edit-repair-issue"
                  value={form.repairIssue}
                  onChange={(e) => onFormChange("repairIssue", e.target.value)}
                  placeholder="e.g. LCD Replacement"
                />
              </EditField>
            </div>
            <EditField label="Parts Cost" htmlFor="edit-parts-cost">
              <Input
                id="edit-parts-cost"
                type="number"
                min={0}
                step="0.01"
                value={form.repairPartsCost}
                onChange={(e) => onFormChange("repairPartsCost", e.target.value)}
              />
            </EditField>
            <EditField label="Labour Cost" htmlFor="edit-labour-cost">
              <Input
                id="edit-labour-cost"
                type="number"
                min={0}
                step="0.01"
                value={form.repairLabourCost}
                onChange={(e) => onFormChange("repairLabourCost", e.target.value)}
              />
            </EditField>
            <EditField label="Total Cost" htmlFor="edit-repair-total-cost">
              <Input
                id="edit-repair-total-cost"
                disabled
                value={((Number(form.repairPartsCost) || 0) + (Number(form.repairLabourCost) || 0)).toFixed(2)}
              />
            </EditField>
            <div className="col-span-3">
              <EditField label="Further Notes" htmlFor="edit-repair-notes">
                <Textarea
                  id="edit-repair-notes"
                  value={form.repairNotes}
                  onChange={(e) => onFormChange("repairNotes", e.target.value)}
                  placeholder="e.g. Have to send back again as wasn't fitted properly"
                />
              </EditField>
            </div>
            <div className="col-span-3">
              <EditField label="Parts Used (one per line)" htmlFor="edit-parts-used">
                <Textarea
                  id="edit-parts-used"
                  value={form.partsUsed}
                  onChange={(e) => onFormChange("partsUsed", e.target.value)}
                  placeholder="e.g. LCD Screen"
                />
              </EditField>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Field label="Assigned Technician">{device.assignedTechnician || "Unassigned"}</Field>
            <Field label="Repair Cost">
              {device.repairPartsCost + device.repairLabourCost
                ? formatGBP(device.repairPartsCost + device.repairLabourCost)
                : "—"}
            </Field>
            <div className="col-span-2">
              <Field label="Parts Used">
                {device.partsUsed.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {device.partsUsed.map((p) => (
                      <Badge key={p} variant="outline">
                        {p}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  "—"
                )}
              </Field>
            </div>
          </div>
        )}
      </div>

      <div>
        <SectionHeading title="Timeline" />
        {device.repairTimeline.length === 0 ? (
          <p className="text-sm text-muted-foreground">No repair activity logged yet.</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {device.repairTimeline.map((event, i) => (
              <li key={event.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <Wrench className="size-3.5" />
                  </span>
                  {i < device.repairTimeline.length - 1 && <span className="mt-1 w-px flex-1 bg-surface-200" />}
                </div>
                <div className="flex flex-1 items-start justify-between gap-2 pb-1">
                  {editingEventId === event.id ? (
                    <div className="flex flex-1 flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="date"
                          value={eventForm.date}
                          onChange={(e) => setEventForm((prev) => ({ ...prev, date: e.target.value }))}
                        />
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="Cost"
                          value={eventForm.cost}
                          onChange={(e) => setEventForm((prev) => ({ ...prev, cost: e.target.value }))}
                        />
                      </div>
                      <Input
                        value={eventForm.label}
                        placeholder="Label"
                        onChange={(e) => setEventForm((prev) => ({ ...prev, label: e.target.value }))}
                      />
                      <Textarea
                        value={eventForm.note}
                        placeholder="Note"
                        onChange={(e) => setEventForm((prev) => ({ ...prev, note: e.target.value }))}
                      />
                      <div className="flex justify-end gap-1.5">
                        <Button variant="ghost" size="sm" onClick={() => setEditingEventId(null)}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={saveEditEvent}>Save</Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="text-sm font-medium text-surface-800">{event.label}</div>
                        <div className="text-xs text-surface-400">{formatDate(event.date)}</div>
                        {event.note && <div className="mt-0.5 text-xs text-surface-500">{event.note}</div>}
                        {event.cost !== undefined && (
                          <div className="mt-0.5 text-xs text-surface-500">Cost: {formatGBP(event.cost)}</div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6 text-surface-400 hover:text-surface-700"
                          title="Edit entry"
                          onClick={() => startEditEvent(event)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6 text-surface-400 hover:text-danger-600"
                          title="Remove entry"
                          onClick={() => onRemoveTimelineEvent(event.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

function ChecklistPassFailButtons({
  passed,
  onChange,
}: {
  passed: boolean | null
  onChange: (passed: boolean | null) => void
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={cn(
          "size-7",
          passed === true && "border-success-500 bg-success-50 text-success-600 hover:bg-success-100"
        )}
        title="Pass"
        onClick={() => onChange(passed === true ? null : true)}
      >
        <Check className="size-4" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className={cn(
          "size-7",
          passed === false && "border-danger-500 bg-danger-50 text-danger-600 hover:bg-danger-100"
        )}
        title="Fail"
        onClick={() => onChange(passed === false ? null : false)}
      >
        <X className="size-4" />
      </Button>
    </div>
  )
}

const QC_RESULT_OPTIONS: EditableFields["qcResult"][] = ["Pending", "Pass", "Fail"]

// Once a device has cleared QC into Ready to List (or moved further along the sale
// pipeline), checklist/QC-result edits must never pull its status backward — it should
// never re-enter the Grading & QC queue even if every check is later marked failed.
const QC_LOCKED_STATUSES: Device["status"][] = [
  "ready_to_list",
  "ready_to_restock",
  "listed",
  "reserved",
  "sold",
  "returned",
]

function QcTab({
  device,
  editMode,
  form,
  onFormChange,
  onChecklistItemChange,
  onBulkChecklistChange,
}: {
  device: Device
  editMode: boolean
  form: EditableFields | null
  onFormChange: FormChange
  onChecklistItemChange: (itemId: string, passed: boolean | null) => void
  onBulkChecklistChange: (passed: boolean) => void
}) {
  const { settings } = useSettingsStore()
  if (editMode && form) {
    const setChecklistItem = (id: string, passed: boolean | null) => {
      onFormChange(
        "qcChecklist",
        form.qcChecklist.map((item) => (item.id === id ? { ...item, passed } : item))
      )
    }

    return (
      <div className="flex flex-col gap-6 px-6 py-5">
        <div>
          <SectionHeading title="Quality Check" />
          <div className="grid grid-cols-3 gap-3">
            <EditField label="Screen Grade" htmlFor="edit-grade-screen">
              <Select value={form.gradeScreen} onValueChange={(v) => onFormChange("gradeScreen", v as GradeLetter)}>
                <SelectTrigger id="edit-grade-screen" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {visibleGrades(settings).map((g) => (
                    <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </EditField>
            <EditField label="Body Grade" htmlFor="edit-grade-body">
              <Select value={form.gradeBody} onValueChange={(v) => onFormChange("gradeBody", v as GradeLetter)}>
                <SelectTrigger id="edit-grade-body" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {visibleGrades(settings).map((g) => (
                    <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </EditField>
            <EditField label="QC Result" htmlFor="edit-qc-result">
              <Select
                value={form.qcResult}
                onValueChange={(v) => {
                  onFormChange("qcResult", v as EditableFields["qcResult"])
                  // A device that just passed QC is ready to move on — save a manual status
                  // change for the common case (mid-repair/other special-cased devices).
                  // Skip once the device is already past QC (Ready to List or later) so this
                  // never drags a listed/sold device back to Ready to List.
                  if (v === "Pass" && !QC_LOCKED_STATUSES.includes(device.status)) onFormChange("status", "ready_to_list")
                }}
              >
                <SelectTrigger id="edit-qc-result" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QC_RESULT_OPTIONS.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </EditField>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center gap-2">
            <h3 className="text-sm font-semibold text-surface-900">Checklist</h3>
            <div className="h-px flex-1 bg-surface-200" />
            {form.qcChecklist.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onFormChange("qcChecklist", form.qcChecklist.map((item) => ({ ...item, passed: true })))
                    onFormChange("qcResult", "Pass")
                    if (!QC_LOCKED_STATUSES.includes(device.status)) onFormChange("status", "ready_to_list")
                  }}
                >
                  Mark All Pass
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onFormChange("qcChecklist", form.qcChecklist.map((item) => ({ ...item, passed: false })))
                    onFormChange("qcResult", "Fail")
                    if (!QC_LOCKED_STATUSES.includes(device.status)) onFormChange("status", "qc_failed")
                  }}
                >
                  Mark All Fail
                </Button>
              </div>
            )}
          </div>
          {form.qcChecklist.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {settings.qcChecklistLabels.length === 0
                ? "No QC checklist items configured — add some in Settings."
                : "Loading checklist…"}
            </p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {form.qcChecklist.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className={cn(item.passed === false && "text-danger-600")}>{item.label}</span>
                  <ChecklistPassFailButtons
                    passed={item.passed}
                    onChange={(passed) => setChecklistItem(item.id, passed)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <SectionHeading title="Additional Notes" />
          <Textarea
            id="edit-qc-notes"
            value={form.qcNotes}
            onChange={(e) => onFormChange("qcNotes", e.target.value)}
            placeholder="e.g. Faint scratch on rear camera lens, doesn't affect photos"
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 px-6 py-5">
      <div>
        <SectionHeading title="Quality Check" />
        <div className="flex items-center gap-3">
          <Field label="Current Grade">
            <GradeBadge grade={device.grade} />
          </Field>
          <Separator orientation="vertical" className="h-8" />
          <Field label="QC Result">
            <Badge
              variant={device.qcResult === "Pass" ? "success" : device.qcResult === "Fail" ? "danger" : "outline"}
            >
              {device.qcResult}
            </Badge>
          </Field>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center gap-2">
          <h3 className="text-sm font-semibold text-surface-900">Checklist</h3>
          <div className="h-px flex-1 bg-surface-200" />
          {device.qcChecklist.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={() => onBulkChecklistChange(true)}>
                Mark All Pass
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => onBulkChecklistChange(false)}>
                Mark All Fail
              </Button>
            </div>
          )}
        </div>
        {device.qcChecklist.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {settings.qcChecklistLabels.length === 0
              ? "No QC checklist items configured — add some in Settings."
              : "Loading checklist…"}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {device.qcChecklist.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span className={cn(item.passed === false && "text-danger-600")}>{item.label}</span>
                <ChecklistPassFailButtons
                  passed={item.passed}
                  onChange={(passed) => onChecklistItemChange(item.id, passed)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {device.qcNotes && (
        <div>
          <SectionHeading title="Additional Notes" />
          <p className="text-sm text-surface-700">{device.qcNotes}</p>
        </div>
      )}
    </div>
  )
}

function SalesTab({
  device,
  editMode,
  form,
  onFormChange,
}: {
  device: Device
  editMode: boolean
  form: EditableFields | null
  onFormChange: FormChange
}) {
  const { settings } = useSettingsStore()
  if (editMode && form) {
    return (
      <div className="flex flex-col gap-6 px-6 py-5">
        <SectionHeading title="Sales" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <EditField label="eBay Listing ID" htmlFor="edit-ebay-id">
            <Input
              id="edit-ebay-id"
              value={form.ebayListingId}
              onChange={(e) => onFormChange("ebayListingId", e.target.value)}
            />
          </EditField>
          <EditField label="Date Sold" htmlFor="edit-date-sold">
            <Input
              id="edit-date-sold"
              type="date"
              value={form.dateSold}
              onChange={(e) => onFormChange("dateSold", e.target.value)}
            />
          </EditField>
          <EditField label="Sold To" htmlFor="edit-sold-to">
            <Select
              value={form.soldTo || undefined}
              onValueChange={(v) => onFormChange("soldTo", v as SoldToChannel)}
            >
              <SelectTrigger id="edit-sold-to" className="w-full"><SelectValue placeholder="Not sold" /></SelectTrigger>
              <SelectContent>
                {settings.soldToChannels.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </EditField>
          <EditField label="Sale Price" htmlFor="edit-sale-price">
            <Input
              id="edit-sale-price"
              type="number"
              min={0}
              step="0.01"
              value={form.salePrice}
              onChange={(e) => onFormChange("salePrice", e.target.value)}
            />
          </EditField>
          <EditField label="Customer" htmlFor="edit-customer">
            <Input
              id="edit-customer"
              value={form.customerName}
              onChange={(e) => onFormChange("customerName", e.target.value)}
              placeholder="Buyer name"
            />
          </EditField>
          <EditField label="Tracking Number" htmlFor="edit-tracking">
            <Input
              id="edit-tracking"
              value={form.trackingNumber}
              onChange={(e) => onFormChange("trackingNumber", e.target.value)}
            />
          </EditField>
          <Field label="Warranty">
            <WarrantyBadge status={form.warranty} />
          </Field>
          <div className="col-span-2">
            <EditField label="Return Details" htmlFor="edit-return-details">
              <Textarea
                id="edit-return-details"
                value={form.returnDetails}
                onChange={(e) => onFormChange("returnDetails", e.target.value)}
              />
            </EditField>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 px-6 py-5">
      <SectionHeading title="Sales" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Field label="eBay Listing">
          {device.ebayListingId ? (
            <span className="inline-flex items-center gap-1 text-brand-700">
              {device.ebayListingId} <ExternalLink className="size-3" />
            </span>
          ) : (
            "Not listed"
          )}
        </Field>
        <Field label="Date Sold">{device.dateSold ? formatDate(device.dateSold) : "—"}</Field>
        <Field label="Sold To">{device.soldTo || "—"}</Field>
        <Field label="Sale Price">{device.salePrice ? formatGBP(device.salePrice) : "—"}</Field>
        <Field label="Customer">{device.customerName || "—"}</Field>
        <Field label="Warranty">
          <WarrantyBadge status={device.warranty} />
        </Field>
        <Field label="Tracking Number">
          {device.trackingNumber ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs">
              <Truck className="size-3.5 text-surface-400" /> {device.trackingNumber}
            </span>
          ) : (
            "—"
          )}
        </Field>
        {device.returnDetails && (
          <div className="col-span-2">
            <Field label="Return Details">{device.returnDetails}</Field>
          </div>
        )}
      </div>
    </div>
  )
}

export function DeviceDrawer({
  device,
  open,
  onOpenChange,
  initialTab,
  onUpdateDevice,
}: {
  device: Device | null
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab: string
  // Resolves to whether the save succeeded — never rejects, so callers that fire this
  // off without awaiting (e.g. the inline table editors in columns.tsx) stay safe, while
  // handleSave below can still tell whether to keep the form open on failure.
  onUpdateDevice: (id: string, patch: Partial<Device>) => Promise<boolean>
}) {
  const { settings } = useSettingsStore()
  const [tab, setTab] = useState(initialTab)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState<EditableFields | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setTab(initialTab)
      setEditMode(false)
      setForm(null)
      setSaveError(null)
    }
  }, [open, initialTab, device?.id])

  // Devices imported before the checklist was linked to imports (and any other device
  // that ends up with none) never had a checklist and had no way to get one — silently
  // backfill it the moment the device is opened, so it's just there, no manual step.
  // seededDeviceIdRef guards against sending the seed request more than once per device
  // — onUpdateDevice isn't memoized by every caller (e.g. grading-qc-page.tsx), so
  // this effect can re-fire on parent re-renders before the first request resolves and
  // updates device.qcChecklist.
  //
  // Also re-syncs a device stuck on a *stale* checklist: editing Settings' QC Checklist
  // Labels only ever affected devices seeded afterward — a device seeded before the edit
  // kept its old label set forever, even if every item on it was still untouched (Pending,
  // never actually gone through QC). Only refreshes when nothing has been answered yet, so
  // real QC work already recorded on the old label set is never silently discarded.
  const seededDeviceIdRef = useRef<string | null>(null)
  useEffect(() => {
    if (!open || !device || settings.qcChecklistLabels.length === 0 || seededDeviceIdRef.current === device.id) return
    const labels = settings.qcChecklistLabels
    const untouched = device.qcChecklist.every((item) => item.passed === null)
    const stale =
      device.qcChecklist.length !== labels.length || device.qcChecklist.some((item, i) => item.label !== labels[i])
    if (untouched && stale) {
      seededDeviceIdRef.current = device.id
      onUpdateDevice(device.id, {
        qcChecklist: labels.map((label, i) => ({ id: `qc-${i}`, label, passed: null })),
      })
    }
  }, [open, device, settings.qcChecklistLabels, onUpdateDevice, seededDeviceIdRef])

  // If edit mode was entered right before the auto-seed above finished, the form
  // snapshot taken in startEdit() would otherwise be stuck showing the empty
  // checklist it started with, even after the device itself gets the real one.
  useEffect(() => {
    if (editMode && device && device.qcChecklist.length > 0) {
      setForm((prev) => (prev && prev.qcChecklist.length === 0 ? { ...prev, qcChecklist: device.qcChecklist } : prev))
    }
  }, [editMode, device])

  const startEdit = () => {
    if (!device) return
    setForm(formFromDevice(device))
    setEditMode(true)
    setSaveError(null)
  }

  const handleFormChange: FormChange = (key, value) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const handleSave = async () => {
    if (!device || !form) return

    const repairPartsCost = Number(form.repairPartsCost) || 0
    const repairLabourCost = Number(form.repairLabourCost) || 0
    // Repair cost rolls into Additional Cost so it's visible in the stock table/reports/
    // dashboard totals without every one of them needing to know about repair fields
    // separately. Swap out the *previous* repair contribution rather than just adding the
    // new total, so re-editing repair cost doesn't double-count on every save.
    const previousRepairTotal = device.repairPartsCost + device.repairLabourCost
    const baseAdditionalCost = Math.max(0, device.additionalCost - previousRepairTotal)
    const additionalCost = baseAdditionalCost + repairPartsCost + repairLabourCost
    let repairTimeline: RepairTimelineEvent[] = device.repairTimeline
    if (form.dateItemGiven || form.repairIssue.trim() || form.dateReturned) {
      const technician = form.assignedTechnician.trim()
      const label = technician
        ? form.dateReturned
          ? `Repaired by ${technician}`
          : `Sent to ${technician}`
        : form.dateReturned
          ? "Internal Repair — Completed"
          : "Internal Repair"
      repairTimeline = [
        ...device.repairTimeline,
        {
          id: `ev-${Date.now()}`,
          date: form.dateItemGiven || new Date().toISOString().slice(0, 10),
          label,
          technician: technician || undefined,
          note: [form.repairIssue.trim(), form.repairNotes.trim()].filter(Boolean).join(" — ") || undefined,
          cost: repairPartsCost + repairLabourCost || undefined,
          returnedDate: form.dateReturned || undefined,
        },
      ]
    }

    // Staff were filling in Sale Price/Sold To on the Sales tab and saving without also
    // remembering to flip the separate Status dropdown to "Sold" by hand — the device sat
    // showing as still in stock despite having sale details on file. Sale Price + Sold To
    // together is what "sale details are added" means here; Scrap is excluded since a
    // scrapped device carrying stale sale-field leftovers shouldn't be resurrected as Sold.
    const hasNewSaleDetails = (Number(form.salePrice) || 0) > 0 && !!form.soldTo
    // Same gap on the Repair tab: staff log "sent to repair" (technician/issue/date given,
    // no return date yet — dateItemGiven/repairIssue/dateReturned all start blank on every
    // open, so this only fires when filled in *this* save) without also flipping Status by
    // hand, so the device never shows up on the Repair page even though it's sitting with a
    // technician. Only steps in from pre-repair stages — a device already further along (or
    // sold/scrapped) that's just getting a historical repair note added shouldn't get
    // yanked backward in the pipeline. Per the client: sent to a named repair guy is
    // "Awaiting Repair" (they haven't picked it up/started yet, from the shop's point of
    // view) — "Internal Repair" is reserved for when no technician is assigned at all.
    const PRE_REPAIR_STATUSES: DeviceStatus[] = ["intake", "testing", "awaiting_repair"]
    const isNewRepairSend = (form.dateItemGiven || form.repairIssue.trim()) && !form.dateReturned
    // Per the client: once a repair comes back from a technician (Date Returned filled in
    // this save), the old assignment is done — it shouldn't keep sitting under that
    // technician's name on the Repair page forever. The technician dropdown wasn't reliably
    // getting cleared by hand on completion, which is exactly what kept repaired devices
    // stuck showing as still "with" whoever last worked on them. Moves it back to Awaiting
    // Repair (not Internal) and clears assignedTechnician in the same save — only applies
    // when it was actually in a repair stage to begin with, not a historical note added to
    // a device that's since moved on (sold, scrapped, etc.).
    const REPAIR_ACTIVE_STATUSES: DeviceStatus[] = ["awaiting_repair", "in_repair"]
    const isRepairCompletion = !!form.dateReturned && REPAIR_ACTIVE_STATUSES.includes(form.status)
    const resolvedStatus: DeviceStatus =
      hasNewSaleDetails && form.status !== "scrap"
        ? "sold"
        : isRepairCompletion
          ? "awaiting_repair"
          : isNewRepairSend && PRE_REPAIR_STATUSES.includes(form.status)
            ? form.assignedTechnician.trim()
              ? "awaiting_repair"
              : "in_repair"
            : form.status

    setSaving(true)
    setSaveError(null)
    const ok = await onUpdateDevice(device.id, {
      repairTimeline,
      manufacturer: form.manufacturer.trim().toUpperCase() || device.manufacturer,
      model: form.model.trim() || device.model,
      capacity: form.capacity.trim(),
      colour: form.colour.trim(),
      batteryHealth: form.batteryHealth.trim() ? Number(form.batteryHealth) : undefined,
      purchasePrice: Number(form.purchasePrice) || 0,
      additionalCost,
      supplier: form.supplier.trim(),
      purchaseDate: form.purchaseDate,
      // These clearable fields all send the literal empty value ("" / 0) rather than
      // `|| undefined` — see the assignedTechnician comment below for why `undefined`
      // silently fails to clear a field at all via this PATCH-based save.
      enteredBy: form.enteredBy.trim(),
      faultMentioned: form.faultMentioned.trim(),
      faultIdentified: form.faultIdentified.trim(),
      furtherNotes: form.furtherNotes.trim(),
      dataWipeStatus: form.dataWipeStatus,
      dataWipeDeadline: form.dataWipeStatus === "DWF" ? form.dataWipeDeadline : "",
      dataWipeDate: form.dataWipeStatus === "DWP" ? form.dataWipeDate : "",
      dataWipeNotes: form.dataWipeStatus === "DWP" ? form.dataWipeNotes.trim() : "",
      status: resolvedStatus,
      icloudStatus: form.icloudStatus,
      warranty: form.warranty,
      // NOT `|| undefined` — JSON.stringify drops undefined keys entirely, so the field
      // would be *absent* from the request body rather than explicitly cleared, and the
      // backend's partial-merge PATCH leaves whatever was already stored untouched. Clearing
      // the technician (picking "Internal Repair") looked like it worked locally but never
      // actually reached the database — the old assignment silently came back on next fetch.
      // An empty string is a real JSON value (survives stringify) and reads back as falsy
      // everywhere assignedTechnician is checked (Repair page grouping, etc.), so it's a
      // safe stand-in for "cleared" without widening the field's type to allow null.
      // Force-cleared on repair completion (see isRepairCompletion above) regardless of
      // whatever the dropdown still shows — the point is it resets automatically rather
      // than depending on staff remembering to pick "Internal Repair" by hand.
      assignedTechnician: isRepairCompletion ? "" : form.assignedTechnician.trim(),
      repairPartsCost,
      repairLabourCost,
      partsUsed: form.partsUsed
        .split("\n")
        .map((p) => p.trim())
        .filter(Boolean),
      grade: { screen: form.gradeScreen, body: form.gradeBody },
      qcResult: form.qcResult,
      qcChecklist: form.qcChecklist,
      qcNotes: form.qcNotes.trim(),
      ebayListingId: form.ebayListingId.trim(),
      dateSold: form.dateSold,
      salePrice: Number(form.salePrice) || 0,
      soldTo: form.soldTo,
      customerName: form.customerName.trim(),
      trackingNumber: form.trackingNumber.trim(),
      returnDetails: form.returnDetails.trim(),
    })

    // Order logging for Sold devices (including the backfill case — a device already
    // marked Sold that never got its order logged, e.g. imported directly as Sold) is
    // handled centrally in device-store.tsx's updateDevice, covering every path that can
    // change a device's status/sale details, not just this drawer, and without needing
    // admin-only ledger read access.

    setSaving(false)
    if (ok) {
      setEditMode(false)
    } else {
      setSaveError("Couldn't save — your edits are still here. Try again.")
    }
  }

  // Quick checklist toggles fire an update per click without waiting for the previous one
  // to round-trip, so reading `device.qcChecklist` (a prop that only updates once its own
  // update resolves) means a second fast click builds its patch off the pre-first-click
  // array — the first click's change never makes it into the array the second click sends,
  // and the whole checklist appears to "reset" once both requests land. Routing every click
  // through this ref instead (updated synchronously, in click order) keeps each patch built
  // on top of the one before it regardless of network timing.
  const checklistRef = useRef<QcChecklistItem[]>(device?.qcChecklist ?? [])
  useEffect(() => {
    checklistRef.current = device?.qcChecklist ?? []
  }, [device?.qcChecklist])

  const handleChecklistItemChange = (itemId: string, passed: boolean | null) => {
    if (!device) return
    const next = checklistRef.current.map((item) => (item.id === itemId ? { ...item, passed } : item))
    checklistRef.current = next
    // Ticking items off one at a time (rather than Pass All/Fail All) never recomputed the
    // overall qcResult, so a device answered item-by-item kept showing its old Pending/Pass/
    // Fail badge even once every item had been checked off. Only settle a verdict once
    // nothing's left unanswered — a checklist still in progress shouldn't get a premature one.
    const allAnswered = next.every((item) => item.passed !== null)
    const anyFailed = next.some((item) => item.passed === false)
    const locked = QC_LOCKED_STATUSES.includes(device.status)
    onUpdateDevice(device.id, {
      qcChecklist: next,
      ...(allAnswered
        ? {
            qcResult: anyFailed ? "Fail" : "Pass",
            ...(locked ? {} : { status: anyFailed ? ("qc_failed" as const) : ("ready_to_list" as const) }),
          }
        : {}),
    })
  }

  const handleBulkChecklistChange = (passed: boolean) => {
    if (!device) return
    const locked = QC_LOCKED_STATUSES.includes(device.status)
    const next = checklistRef.current.map((item) => ({ ...item, passed }))
    checklistRef.current = next
    onUpdateDevice(device.id, {
      qcChecklist: next,
      qcResult: passed ? "Pass" : "Fail",
      // A device that just passed/failed QC moves on — but never once it's already past
      // QC (Ready to List or later), so this can't drag it back into the QC queue.
      ...(locked ? {} : { status: passed ? ("ready_to_list" as const) : ("qc_failed" as const) }),
    })
  }

  const handleRemoveTimelineEvent = (eventId: string) => {
    if (!device) return
    if (!window.confirm("Remove this timeline entry? This can't be undone.")) return
    onUpdateDevice(device.id, {
      repairTimeline: device.repairTimeline.filter((e) => e.id !== eventId),
    })
  }

  const handleEditTimelineEvent = (eventId: string, patch: Partial<RepairTimelineEvent>) => {
    if (!device) return
    onUpdateDevice(device.id, {
      repairTimeline: device.repairTimeline.map((e) => (e.id === eventId ? { ...e, ...patch } : e)),
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent widthClassName="w-full sm:max-w-2xl" className="p-0">
        {device && (
          <>
            <SheetHeader className="pr-14">
              <div className="flex items-center gap-2 text-xs text-surface-400">
                <Package className="size-3.5" /> {device.batchNo}
                <Circle className="size-1 fill-current" />
                <Calendar className="size-3.5" /> {formatDate(device.purchaseDate)}
              </div>
              <SheetTitle className="flex items-center gap-2 text-lg">
                {device.model}
                <GradeBadge grade={device.grade} />
              </SheetTitle>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="font-mono text-xs text-surface-500">{device.sku}</span>
                <StatusChip status={device.status} />
              </div>
            </SheetHeader>

            <div className="flex items-center justify-end gap-2 border-b border-surface-200 px-6 py-2.5">
              {editMode ? (
                <>
                  {saveError && <span className="mr-auto text-xs text-danger-600">{saveError}</span>}
                  <Button variant="secondary" size="sm" onClick={() => setEditMode(false)} disabled={saving}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={saving}>
                    {saving ? "Saving…" : "Save Changes"}
                  </Button>
                </>
              ) : (
                <Button variant="secondary" size="sm" onClick={startEdit}>
                  <Pencil className="size-3.5" /> Edit
                </Button>
              )}
            </div>

            <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
              <div className="border-b border-surface-200 px-6 py-3">
                <TabsList>
                  <TabsTrigger value="device">Overview</TabsTrigger>
                  <TabsTrigger value="repair">Repair</TabsTrigger>
                  <TabsTrigger value="qc">QC</TabsTrigger>
                  <TabsTrigger value="sales">Sales</TabsTrigger>
                </TabsList>
              </div>
              <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
                <TabsContent value="device" className="m-0">
                  <OverviewTab device={device} editMode={editMode} form={form} onFormChange={handleFormChange} />
                </TabsContent>
                <TabsContent value="repair" className="m-0">
                  <RepairTab
                    device={device}
                    editMode={editMode}
                    form={form}
                    onFormChange={handleFormChange}
                    onRemoveTimelineEvent={handleRemoveTimelineEvent}
                    onEditTimelineEvent={handleEditTimelineEvent}
                  />
                </TabsContent>
                <TabsContent value="qc" className="m-0">
                  <QcTab
                    device={device}
                    editMode={editMode}
                    form={form}
                    onFormChange={handleFormChange}
                    onChecklistItemChange={handleChecklistItemChange}
                    onBulkChecklistChange={handleBulkChecklistChange}
                  />
                </TabsContent>
                <TabsContent value="sales" className="m-0">
                  <SalesTab device={device} editMode={editMode} form={form} onFormChange={handleFormChange} />
                </TabsContent>
              </div>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
