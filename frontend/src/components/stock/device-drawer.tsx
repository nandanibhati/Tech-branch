import { useEffect, useState } from "react"
import {
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  MinusCircle,
  Package,
  Pencil,
  Truck,
  Wrench,
  XCircle,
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
import { ScrollArea } from "@/components/ui/scroll-area"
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
import {
  DEVICE_STATUS_META,
  type DataWipeStatus,
  type Device,
  type DeviceStatus,
  type ICloudStatus,
  type WarrantyStatus,
} from "@/types/device"

interface EditableOverview {
  manufacturer: string
  model: string
  capacity: string
  colour: string
  batteryHealth: string
  purchasePrice: string
  supplier: string
  purchaseDate: string
  faultMentioned: string
  faultIdentified: string
  furtherNotes: string
  dataWipeStatus: DataWipeStatus
  status: DeviceStatus
  icloudStatus: ICloudStatus
  warranty: WarrantyStatus
}

function formFromDevice(device: Device): EditableOverview {
  return {
    manufacturer: device.manufacturer,
    model: device.model,
    capacity: device.capacity,
    colour: device.colour,
    batteryHealth: String(device.batteryHealth),
    purchasePrice: String(device.purchasePrice),
    supplier: device.supplier,
    purchaseDate: device.purchaseDate,
    faultMentioned: device.faultMentioned,
    faultIdentified: device.faultIdentified,
    furtherNotes: device.furtherNotes,
    dataWipeStatus: device.dataWipeStatus,
    status: device.status,
    icloudStatus: device.icloudStatus,
    warranty: device.warranty,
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

function OverviewTab({
  device,
  editMode,
  form,
  onFormChange,
}: {
  device: Device
  editMode: boolean
  form: EditableOverview | null
  onFormChange: <K extends keyof EditableOverview>(key: K, value: EditableOverview[K]) => void
}) {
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
            <Select value={form.dataWipeStatus} onValueChange={(v) => onFormChange("dataWipeStatus", v as DataWipeStatus)}>
              <SelectTrigger id="edit-dwp" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="DWP">DWP</SelectItem>
                <SelectItem value="DWF">DWF</SelectItem>
              </SelectContent>
            </Select>
          </EditField>
          <EditField label="Status" htmlFor="edit-status">
            <Select value={form.status} onValueChange={(v) => onFormChange("status", v as DeviceStatus)}>
              <SelectTrigger id="edit-status" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(DEVICE_STATUS_META).map(([value, meta]) => (
                  <SelectItem key={value} value={value}>{meta.label}</SelectItem>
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
                <SelectItem value="In Warranty">In Warranty</SelectItem>
                <SelectItem value="Out of Warranty">Out of Warranty</SelectItem>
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
            <Field label="Battery Health">{device.batteryHealth}%</Field>
            <Field label="Purchase Price">{formatGBP(device.purchasePrice)}</Field>
            <Field label="Supplier">{device.supplier}</Field>
            <Field label="Purchase Date">{formatDate(device.purchaseDate)}</Field>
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
        <StatusChip status={device.status} />
        <ICloudBadge status={device.icloudStatus} />
        <WarrantyBadge status={device.warranty} />
      </div>
    </div>
  )
}

function RepairTab({ device }: { device: Device }) {
  const totalCost = device.repairPartsCost + device.repairLabourCost
  return (
    <div className="flex flex-col gap-6 px-6 py-5">
      <div>
        <SectionHeading title="Repair" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field label="Assigned Technician">{device.assignedTechnician || "Unassigned"}</Field>
          <Field label="Repair Cost">{totalCost ? formatGBP(totalCost) : "—"}</Field>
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
      </div>

      <div>
        <SectionHeading title="Timeline" />
        <ol className="flex flex-col gap-4">
          {device.repairTimeline.map((event, i) => (
            <li key={event.id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <Wrench className="size-3.5" />
                </span>
                {i < device.repairTimeline.length - 1 && <span className="mt-1 w-px flex-1 bg-surface-200" />}
              </div>
              <div className="pb-1">
                <div className="text-sm font-medium text-surface-800">{event.label}</div>
                <div className="text-xs text-surface-400">{formatDate(event.date)}</div>
                {event.note && <div className="mt-0.5 text-xs text-surface-500">{event.note}</div>}
                {event.cost !== undefined && (
                  <div className="mt-0.5 text-xs text-surface-500">Cost: {formatGBP(event.cost)}</div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function QcTab({ device }: { device: Device }) {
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
        <SectionHeading title="Checklist" />
        {device.qcChecklist.length === 0 ? (
          <p className="text-sm text-muted-foreground">QC has not started for this device yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {device.qcChecklist.map((item) => (
              <li key={item.id} className="flex items-center gap-2.5 text-sm">
                {item.passed === true && <CheckCircle2 className="size-4 shrink-0 text-success-500" />}
                {item.passed === false && <XCircle className="size-4 shrink-0 text-danger-500" />}
                {item.passed === null && <MinusCircle className="size-4 shrink-0 text-surface-300" />}
                <span className={cn(item.passed === false && "text-danger-600")}>{item.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function SalesTab({ device }: { device: Device }) {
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
  onUpdateDevice: (id: string, patch: Partial<Device>) => void
}) {
  const [tab, setTab] = useState(initialTab)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState<EditableOverview | null>(null)

  useEffect(() => {
    if (open) {
      setTab(initialTab)
      setEditMode(false)
      setForm(null)
    }
  }, [open, initialTab, device?.id])

  const startEdit = () => {
    if (!device) return
    setForm(formFromDevice(device))
    setEditMode(true)
  }

  const handleFormChange = <K extends keyof EditableOverview>(key: K, value: EditableOverview[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const handleSave = () => {
    if (!device || !form) return
    onUpdateDevice(device.id, {
      manufacturer: form.manufacturer.trim().toUpperCase() || device.manufacturer,
      model: form.model.trim() || device.model,
      capacity: form.capacity.trim(),
      colour: form.colour.trim(),
      batteryHealth: Number(form.batteryHealth) || 0,
      purchasePrice: Number(form.purchasePrice) || 0,
      supplier: form.supplier.trim(),
      purchaseDate: form.purchaseDate,
      faultMentioned: form.faultMentioned.trim(),
      faultIdentified: form.faultIdentified.trim(),
      furtherNotes: form.furtherNotes.trim(),
      dataWipeStatus: form.dataWipeStatus,
      status: form.status,
      icloudStatus: form.icloudStatus,
      warranty: form.warranty,
    })
    setEditMode(false)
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
                  <Button variant="secondary" size="sm" onClick={() => setEditMode(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSave}>
                    Save Changes
                  </Button>
                </>
              ) : (
                <Button variant="secondary" size="sm" onClick={startEdit} disabled={tab !== "device"}>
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
              <ScrollArea className="min-h-0 flex-1">
                <TabsContent value="device" className="m-0">
                  <OverviewTab device={device} editMode={editMode} form={form} onFormChange={handleFormChange} />
                </TabsContent>
                <TabsContent value="repair" className="m-0">
                  <RepairTab device={device} />
                </TabsContent>
                <TabsContent value="qc" className="m-0">
                  <QcTab device={device} />
                </TabsContent>
                <TabsContent value="sales" className="m-0">
                  <SalesTab device={device} />
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
