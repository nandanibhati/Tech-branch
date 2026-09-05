"use client"

import { type FormEvent, type ReactNode, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Award,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Wallet,
  Wrench,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { DeviceImage } from "@/components/stock/device-image"
import {
  DataWipeBadge,
  GradeBadge,
  ICloudBadge,
  StatusChip,
  WarrantyBadge,
} from "@/components/stock/device-badges"
import { useDeviceStore } from "@/lib/device-store"
import { addDaysFromToday } from "@/lib/dwf"
import { NAV_STATE_KEYS, popNavState, pushNavState } from "@/lib/nav-state"
import { useSettingsStore } from "@/lib/settings-store"
import { statusLabel, visibleDataWipeStatuses, visibleGrades, visibleStatuses, visibleWarrantyStatuses } from "@/lib/status-options"
import { cn } from "@/lib/utils"
import {
  type DataWipeStatus,
  type Device,
  type DeviceStatus,
  type GradeLetter,
  type ICloudStatus,
  type RepairTimelineEvent,
  type SoldToChannel,
  type WarrantyStatus,
} from "@/types/device"

type Tone = "blue" | "green" | "orange" | "purple" | "cyan"

const TONE_CHIP: Record<Tone, string> = {
  blue: "from-tile-blue-chip-from to-tile-blue-chip-to",
  green: "from-tile-green-chip-from to-tile-green-chip-to",
  orange: "from-tile-orange-chip-from to-tile-orange-chip-to",
  purple: "from-tile-purple-chip-from to-tile-purple-chip-to",
  cyan: "from-tile-cyan-chip-from to-tile-cyan-chip-to",
}

interface FormState {
  batchNo: string
  purchaseDate: string
  enteredBy: string
  sku: string
  imei: string
  dataWipeStatus: DataWipeStatus
  dataWipeDeadline: string
  manufacturer: string
  model: string
  capacity: string
  colour: string
  batteryHealth: string
  quantity: string
  supplier: string
  purchasePrice: string
  additionalCost: string
  faultMentioned: string
  faultIdentified: string
  furtherNotes: string
  action: string
  assignedTechnician: string
  dateItemGiven: string
  dateReturned: string
  repairIssue: string
  repairPartsCost: string
  repairLabourCost: string
  repairNotes: string
  gradeScreen: GradeLetter
  gradeBody: GradeLetter
  status: DeviceStatus
  icloudStatus: ICloudStatus
  warranty: WarrantyStatus
  dateSold: string
  salePrice: string
  soldTo: SoldToChannel | ""
  customerName: string
  returnDetails: string
}

const INITIAL_FORM: FormState = {
  batchNo: "",
  purchaseDate: new Date().toISOString().slice(0, 10),
  enteredBy: "",
  sku: "",
  imei: "",
  dataWipeStatus: "DWP",
  dataWipeDeadline: "",
  manufacturer: "",
  model: "",
  capacity: "",
  colour: "",
  batteryHealth: "100",
  quantity: "1",
  supplier: "",
  purchasePrice: "0",
  additionalCost: "0",
  faultMentioned: "",
  faultIdentified: "",
  furtherNotes: "",
  action: "",
  assignedTechnician: "",
  dateItemGiven: "",
  dateReturned: "",
  repairIssue: "",
  repairPartsCost: "0",
  repairLabourCost: "0",
  repairNotes: "",
  gradeScreen: "B",
  gradeBody: "B",
  status: "testing",
  icloudStatus: "UNLOCKED",
  warranty: "Out of Warranty",
  dateSold: "",
  salePrice: "",
  soldTo: "",
  customerName: "",
  returnDetails: "",
}

function SectionCard({
  title,
  icon: Icon,
  tone,
  children,
}: {
  title: string
  icon: React.ComponentType<{ className?: string }>
  tone: Tone
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-surface-200 bg-card p-6 shadow-soft">
      <div className="mb-5 flex items-center gap-3">
        <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm", TONE_CHIP[tone])}>
          <Icon className="size-[18px] text-white" />
        </div>
        <h3 className="text-[15px] font-semibold text-surface-900">{title}</h3>
      </div>
      {children}
    </section>
  )
}

function FormRow({
  label,
  htmlFor,
  required,
  span,
  preview,
  children,
}: {
  label: string
  htmlFor: string
  required?: boolean
  span?: 2 | 3
  preview?: ReactNode
  children: ReactNode
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", span === 2 && "sm:col-span-2", span === 3 && "sm:col-span-3")}>
      <div className="flex items-center justify-between">
        <Label htmlFor={htmlFor}>
          {label}
          {required && <span className="ml-0.5 text-danger-500">*</span>}
        </Label>
        {preview}
      </div>
      {children}
    </div>
  )
}

function BatteryHealthBar({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value))
  const tone = clamped >= 90 ? "bg-success-500" : clamped >= 80 ? "bg-warning-500" : "bg-danger-500"
  return (
    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-200">
      <div className={cn("h-full transition-all", tone)} style={{ width: `${clamped}%` }} />
    </div>
  )
}

interface FromPurchaseOrder {
  id: string
  poNumber: string
  supplier: string
}

export function ManualEntryPage() {
  const router = useRouter()
  const [fromPurchaseOrder] = useState<FromPurchaseOrder | undefined>(() =>
    popNavState<FromPurchaseOrder>(NAV_STATE_KEYS.fromPurchaseOrder)
  )
  const backTarget = fromPurchaseOrder ? `/purchase/${encodeURIComponent(fromPurchaseOrder.id)}` : "/stock"

  const { devices, addDevice } = useDeviceStore()
  const { settings } = useSettingsStore()
  const [form, setForm] = useState<FormState>(() =>
    fromPurchaseOrder
      ? { ...INITIAL_FORM, batchNo: fromPurchaseOrder.poNumber, supplier: fromPurchaseOrder.supplier }
      : INITIAL_FORM
  )
  const [error, setError] = useState<string | null>(null)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const sku = form.sku.trim()
    const imei = form.imei.trim()
    const manufacturer = form.manufacturer.trim()
    const model = form.model.trim()
    const enteredBy = form.enteredBy.trim()

    if (!sku || !imei || !manufacturer || !model || !enteredBy) {
      setError("SKU, IMEI, Manufacturer, Model and Entered By are required.")
      return
    }
    if (devices.some((d) => d.imei === imei)) {
      setError(`A device with IMEI ${imei} already exists in stock.`)
      return
    }

    const repairPartsCost = Number(form.repairPartsCost) || 0
    const repairLabourCost = Number(form.repairLabourCost) || 0
    const repairTimeline: RepairTimelineEvent[] = [
      { id: "ev-new", date: new Date().toISOString().slice(0, 10), label: "Added to stock" },
    ]
    if (form.dateItemGiven || form.repairIssue.trim() || form.dateReturned) {
      const technician = form.assignedTechnician.trim()
      const label = technician
        ? form.dateReturned
          ? `Repaired by ${technician}`
          : `Sent to ${technician}`
        : form.dateReturned
          ? "Internal Repair — Completed"
          : "Internal Repair"
      repairTimeline.push({
        id: "ev-repair",
        date: form.dateItemGiven || form.purchaseDate,
        label,
        technician: technician || undefined,
        note: [form.repairIssue.trim(), form.repairNotes.trim()].filter(Boolean).join(" — ") || undefined,
        cost: repairPartsCost + repairLabourCost || undefined,
      })
    }

    const device: Device = {
      id: imei,
      sku,
      imei,
      batchNo: form.batchNo.trim() || "—",
      purchaseOrderId: fromPurchaseOrder?.id,
      enteredBy,
      dataWipeStatus: form.dataWipeStatus,
      dataWipeDeadline: form.dataWipeStatus === "DWF" ? form.dataWipeDeadline || undefined : undefined,
      manufacturer: manufacturer.toUpperCase(),
      model,
      capacity: form.capacity.trim() || "unspecified",
      colour: form.colour.trim() || "Unspecified",
      batteryHealth: Number(form.batteryHealth) || 0,
      quantity: Number(form.quantity) || 1,
      purchasePrice: Number(form.purchasePrice) || 0,
      // Repair cost rolls into Additional Cost so it's visible in the stock table/reports/
      // dashboard totals without every one of them needing to know about repair fields
      // separately — same convention device-drawer.tsx uses when a repair is saved later.
      additionalCost: (Number(form.additionalCost) || 0) + repairPartsCost + repairLabourCost,
      supplier: form.supplier.trim(),
      purchaseDate: form.purchaseDate || new Date().toISOString().slice(0, 10),
      faultMentioned: form.faultMentioned.trim(),
      faultIdentified: form.faultIdentified.trim(),
      furtherNotes: form.furtherNotes.trim(),
      action: form.action.trim() || "Awaiting Triage",
      grade: { screen: form.gradeScreen, body: form.gradeBody },
      status: form.status,
      wholesaleVisible: false,
      icloudStatus: form.icloudStatus,
      warranty: form.warranty,
      assignedTechnician: form.assignedTechnician.trim() || undefined,
      repairPartsCost,
      repairLabourCost,
      partsUsed: [],
      repairTimeline,
      qcChecklist: settings.qcChecklistLabels.map((label, i) => ({ id: `qc-${i}`, label, passed: null })),
      qcResult: "Pending",
      dateSold: form.dateSold || undefined,
      salePrice: form.salePrice ? Number(form.salePrice) : undefined,
      soldTo: form.soldTo || undefined,
      customerName: form.customerName.trim() || undefined,
      returnDetails: form.returnDetails.trim() || undefined,
    }

    setSubmitting(true)
    try {
      await addDevice(device)
      pushNavState(NAV_STATE_KEYS.addedDeviceLabel, `${device.manufacturer} ${device.model}`)
      router.push(backTarget)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save device.")
      setSubmitting(false)
    }
  }

  const previewManufacturer = form.manufacturer.trim().toUpperCase() || "UNSPECIFIED"
  const batteryHealthValue = Number(form.batteryHealth) || 0

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-6">
        <button
          type="button"
          onClick={() => router.push(backTarget)}
          className="flex items-center gap-1 text-xs font-medium text-surface-500 hover:text-surface-700"
        >
          <ArrowLeft className="size-3.5" /> {fromPurchaseOrder ? `Back to ${fromPurchaseOrder.poNumber}` : "Back to Stock List"}
        </button>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-500 to-accent-blue-600 px-6 py-6 shadow-[0_12px_32px_-12px_rgba(107,146,96,0.5)]">
          <div className="absolute -top-10 -right-10 size-40 rounded-full bg-white/10" />
          <div className="absolute -bottom-14 right-24 size-32 rounded-full bg-white/10" />
          <div className="relative flex items-center gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
              <Sparkles className="size-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-white">Add Device</h1>
              <p className="mt-0.5 text-sm text-white/80">Manually enter a device into stock — matches your intake spreadsheet columns.</p>
            </div>
          </div>
        </div>

        {fromPurchaseOrder && (
          <div className="flex items-center gap-2.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
            <ShoppingCart className="size-4 shrink-0" />
            Receiving stock for <span className="font-semibold">{fromPurchaseOrder.poNumber}</span> from{" "}
            <span className="font-semibold">{fromPurchaseOrder.supplier}</span>. Batch No and Supplier below are
            pre-filled — submit adds this device and links it back to the purchase order.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-surface-200 bg-card p-4 shadow-soft">
          <DeviceImage manufacturer={previewManufacturer} className="size-16 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-semibold text-surface-900">
              {form.model.trim() || "New device"}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-surface-500">
              <span className="font-mono">{form.sku.trim() || "SKU pending"}</span>
              {form.capacity.trim() && (
                <>
                  <span>·</span>
                  <span>{form.capacity.trim().toUpperCase()}</span>
                </>
              )}
              {form.colour.trim() && (
                <>
                  <span>·</span>
                  <span>{form.colour.trim()}</span>
                </>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <DataWipeBadge status={form.dataWipeStatus} />
              <GradeBadge grade={{ screen: form.gradeScreen, body: form.gradeBody }} />
              <StatusChip status={form.status} />
              <ICloudBadge status={form.icloudStatus} />
              <WarrantyBadge status={form.warranty} />
              {(form.assignedTechnician.trim() || form.dateItemGiven || form.repairIssue.trim()) && (
                <Badge variant="brand" className="gap-1.5">
                  <Wrench className="size-3" /> {form.assignedTechnician.trim() || "Internal Repair"}
                </Badge>
              )}
              <Badge variant="outline" className="gap-1.5">
                <BatteryHealthBar value={batteryHealthValue} />
                {batteryHealthValue}%
              </Badge>
            </div>
          </div>
        </div>

        <form id="manual-entry-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
          <SectionCard title="Device Information" icon={Smartphone} tone="blue">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-3">
              <FormRow label="Batch No" htmlFor="batchNo">
                <Input id="batchNo" value={form.batchNo} onChange={(e) => set("batchNo", e.target.value)} placeholder="e.g. 235" />
              </FormRow>
              <FormRow label="Purchase Date" htmlFor="purchaseDate">
                <Input
                  id="purchaseDate"
                  type="date"
                  value={form.purchaseDate}
                  onChange={(e) => set("purchaseDate", e.target.value)}
                />
              </FormRow>
              <FormRow label="Entered By" htmlFor="enteredBy" required>
                <Input
                  id="enteredBy"
                  value={form.enteredBy}
                  onChange={(e) => set("enteredBy", e.target.value)}
                  placeholder="Your name"
                  required
                />
              </FormRow>
              <FormRow label="SKU No" htmlFor="sku" required>
                <Input id="sku" value={form.sku} onChange={(e) => set("sku", e.target.value)} placeholder="e.g. AG-018" required />
              </FormRow>
              <FormRow label="IMEI" htmlFor="imei" required>
                <Input id="imei" value={form.imei} onChange={(e) => set("imei", e.target.value)} placeholder="15-16 digit IMEI" required />
              </FormRow>
              <FormRow
                label="DWP / DWF"
                htmlFor="dataWipeStatus"
                preview={<DataWipeBadge status={form.dataWipeStatus} />}
              >
                <Select
                  value={form.dataWipeStatus}
                  onValueChange={(v) => {
                    set("dataWipeStatus", v as DataWipeStatus)
                    if (v === "DWF" && !form.dataWipeDeadline) {
                      set("dataWipeDeadline", addDaysFromToday(settings.dataWipeDeadlineDays))
                    }
                  }}
                >
                  <SelectTrigger id="dataWipeStatus" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {visibleDataWipeStatuses(settings).map((v) => (
                      <SelectItem key={v} value={v}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
              {form.dataWipeStatus === "DWF" && (
                <FormRow label="Data Wipe Deadline" htmlFor="dataWipeDeadline">
                  <Input
                    id="dataWipeDeadline"
                    type="date"
                    value={form.dataWipeDeadline}
                    onChange={(e) => set("dataWipeDeadline", e.target.value)}
                  />
                </FormRow>
              )}
              <FormRow label="Manufacturer" htmlFor="manufacturer" required>
                <Input
                  id="manufacturer"
                  value={form.manufacturer}
                  onChange={(e) => set("manufacturer", e.target.value)}
                  placeholder="e.g. Apple"
                  required
                />
              </FormRow>
              <FormRow label="Model" htmlFor="model" required span={2}>
                <Input
                  id="model"
                  value={form.model}
                  onChange={(e) => set("model", e.target.value)}
                  placeholder="e.g. IPHONE 12 128GB"
                  required
                />
              </FormRow>
              <FormRow label="Capacity" htmlFor="capacity">
                <Input id="capacity" value={form.capacity} onChange={(e) => set("capacity", e.target.value)} placeholder="e.g. 128gb" />
              </FormRow>
              <FormRow label="Colour" htmlFor="colour">
                <Input id="colour" value={form.colour} onChange={(e) => set("colour", e.target.value)} placeholder="e.g. Black" />
              </FormRow>
              <FormRow
                label="Battery Health (%)"
                htmlFor="batteryHealth"
                preview={<BatteryHealthBar value={batteryHealthValue} />}
              >
                <Input
                  id="batteryHealth"
                  type="number"
                  min={0}
                  max={100}
                  value={form.batteryHealth}
                  onChange={(e) => set("batteryHealth", e.target.value)}
                />
              </FormRow>
              <FormRow label="Quantity" htmlFor="quantity">
                <Input id="quantity" type="number" min={1} value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />
              </FormRow>
            </div>
          </SectionCard>

          <SectionCard title="Purchase & Cost" icon={Wallet} tone="green">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-3">
              <FormRow label="Supplier" htmlFor="supplier">
                <Input
                  id="supplier"
                  list="supplier-options"
                  value={form.supplier}
                  onChange={(e) => set("supplier", e.target.value)}
                />
                <datalist id="supplier-options">
                  {settings.suppliers.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </FormRow>
              <FormRow label="Price" htmlFor="purchasePrice">
                <Input
                  id="purchasePrice"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.purchasePrice}
                  onChange={(e) => set("purchasePrice", e.target.value)}
                />
              </FormRow>
              <FormRow label="Additional Cost" htmlFor="additionalCost">
                <Input
                  id="additionalCost"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.additionalCost}
                  onChange={(e) => set("additionalCost", e.target.value)}
                />
              </FormRow>
            </div>
          </SectionCard>

          <SectionCard title="Inspection" icon={Search} tone="orange">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
              <FormRow label="Fault Mentioned" htmlFor="faultMentioned">
                <Input id="faultMentioned" value={form.faultMentioned} onChange={(e) => set("faultMentioned", e.target.value)} />
              </FormRow>
              <FormRow label="Fault Identified" htmlFor="faultIdentified">
                <Input id="faultIdentified" value={form.faultIdentified} onChange={(e) => set("faultIdentified", e.target.value)} />
              </FormRow>
              <FormRow label="Further Notes" htmlFor="furtherNotes" span={2}>
                <Textarea id="furtherNotes" value={form.furtherNotes} onChange={(e) => set("furtherNotes", e.target.value)} />
              </FormRow>
              <FormRow label="Action" htmlFor="action" span={2}>
                <Input
                  id="action"
                  value={form.action}
                  onChange={(e) => set("action", e.target.value)}
                  placeholder="e.g. Send to Callum Reed"
                />
              </FormRow>
            </div>
          </SectionCard>

          <SectionCard title="Repair (if sent for repair)" icon={Wrench} tone="purple">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-3">
              <FormRow label="Repair Guy / Technician" htmlFor="assignedTechnician">
                <Select
                  value={form.assignedTechnician || undefined}
                  onValueChange={(v) => set("assignedTechnician", v)}
                >
                  <SelectTrigger id="assignedTechnician" className="w-full">
                    <SelectValue placeholder="Internal Repair" />
                  </SelectTrigger>
                  <SelectContent>
                    {settings.technicians.map((name) => (
                      <SelectItem key={name} value={name}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
              <FormRow label="Date Item Given" htmlFor="dateItemGiven">
                <Input
                  id="dateItemGiven"
                  type="date"
                  value={form.dateItemGiven}
                  onChange={(e) => set("dateItemGiven", e.target.value)}
                />
              </FormRow>
              <FormRow label="Date Returned" htmlFor="dateReturned">
                <Input
                  id="dateReturned"
                  type="date"
                  value={form.dateReturned}
                  onChange={(e) => set("dateReturned", e.target.value)}
                />
              </FormRow>
              <FormRow label="Issue" htmlFor="repairIssue" span={3}>
                <Input
                  id="repairIssue"
                  value={form.repairIssue}
                  onChange={(e) => set("repairIssue", e.target.value)}
                  placeholder="e.g. LCD Replacement"
                />
              </FormRow>
              <FormRow label="Parts Cost" htmlFor="repairPartsCost">
                <Input
                  id="repairPartsCost"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.repairPartsCost}
                  onChange={(e) => set("repairPartsCost", e.target.value)}
                />
              </FormRow>
              <FormRow label="Labour Cost" htmlFor="repairLabourCost">
                <Input
                  id="repairLabourCost"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.repairLabourCost}
                  onChange={(e) => set("repairLabourCost", e.target.value)}
                />
              </FormRow>
              <FormRow label="Total Cost" htmlFor="repairTotalCost">
                <Input
                  id="repairTotalCost"
                  disabled
                  value={((Number(form.repairPartsCost) || 0) + (Number(form.repairLabourCost) || 0)).toFixed(2)}
                />
              </FormRow>
              <FormRow label="Further Notes" htmlFor="repairNotes" span={3}>
                <Textarea
                  id="repairNotes"
                  value={form.repairNotes}
                  onChange={(e) => set("repairNotes", e.target.value)}
                  placeholder="e.g. Have to send back again as wasn't fitted properly"
                />
              </FormRow>
            </div>
          </SectionCard>

          <SectionCard title="Grading & Status" icon={Award} tone="purple">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-3">
              <FormRow label="Screen Grade" htmlFor="gradeScreen">
                <Select value={form.gradeScreen} onValueChange={(v) => set("gradeScreen", v as GradeLetter)}>
                  <SelectTrigger id="gradeScreen" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {visibleGrades(settings).map((g) => (
                      <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
              <FormRow label="Body Grade" htmlFor="gradeBody">
                <Select value={form.gradeBody} onValueChange={(v) => set("gradeBody", v as GradeLetter)}>
                  <SelectTrigger id="gradeBody" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {visibleGrades(settings).map((g) => (
                      <SelectItem key={g} value={g}>Grade {g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
              <FormRow label="Status" htmlFor="status" preview={<StatusChip status={form.status} />}>
                <Select value={form.status} onValueChange={(v) => set("status", v as DeviceStatus)}>
                  <SelectTrigger id="status" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {visibleStatuses(settings).map((value) => (
                      <SelectItem key={value} value={value}>{statusLabel(settings, value)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
              <FormRow label="iCloud" htmlFor="icloudStatus" preview={<ICloudBadge status={form.icloudStatus} />}>
                <Select value={form.icloudStatus} onValueChange={(v) => set("icloudStatus", v as ICloudStatus)}>
                  <SelectTrigger id="icloudStatus" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOCKED">Locked</SelectItem>
                    <SelectItem value="UNLOCKED">Unlocked</SelectItem>
                  </SelectContent>
                </Select>
              </FormRow>
              <FormRow label="Warranty" htmlFor="warranty" preview={<WarrantyBadge status={form.warranty} />}>
                <Select value={form.warranty} onValueChange={(v) => set("warranty", v as WarrantyStatus)}>
                  <SelectTrigger id="warranty" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {visibleWarrantyStatuses(settings).map((v) => (
                      <SelectItem key={v} value={v}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
            </div>
          </SectionCard>

          <SectionCard title="Sale Info (if already sold)" icon={ShoppingBag} tone="cyan">
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
              <FormRow label="Date Sold" htmlFor="dateSold">
                <Input id="dateSold" type="date" value={form.dateSold} onChange={(e) => set("dateSold", e.target.value)} />
              </FormRow>
              <FormRow label="Sale Price" htmlFor="salePrice">
                <Input
                  id="salePrice"
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.salePrice}
                  onChange={(e) => set("salePrice", e.target.value)}
                />
              </FormRow>
              <FormRow label="Sold To" htmlFor="soldTo">
                <Select value={form.soldTo || undefined} onValueChange={(v) => set("soldTo", v as SoldToChannel)}>
                  <SelectTrigger id="soldTo" className="w-full"><SelectValue placeholder="Not sold" /></SelectTrigger>
                  <SelectContent>
                    {settings.soldToChannels.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
              <FormRow label="Customer" htmlFor="customerName">
                <Input
                  id="customerName"
                  value={form.customerName}
                  onChange={(e) => set("customerName", e.target.value)}
                  placeholder="Buyer name"
                />
              </FormRow>
              <FormRow label="Return Details" htmlFor="returnDetails">
                <Textarea id="returnDetails" value={form.returnDetails} onChange={(e) => set("returnDetails", e.target.value)} />
              </FormRow>
            </div>
          </SectionCard>

          <div className="flex items-center justify-end gap-3 rounded-2xl border border-surface-200 bg-card p-4 shadow-soft">
            {error && <span className="mr-auto text-sm text-danger-600">{error}</span>}
            <Button type="button" variant="secondary" onClick={() => router.push(backTarget)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={submitting}>
              <Plus className="size-4" /> {submitting ? "Adding…" : "Add Device"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
