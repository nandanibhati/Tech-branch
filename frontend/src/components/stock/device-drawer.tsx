import { useEffect, useState } from "react"
import {
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  MinusCircle,
  Package,
  Truck,
  Wrench,
  XCircle,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { formatDate, formatGBP } from "@/lib/format"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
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
import type { Device } from "@/types/device"

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-medium tracking-wide text-surface-400 uppercase">{label}</span>
      <div className="text-sm text-surface-800">{children}</div>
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

function OverviewTab({ device }: { device: Device }) {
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
}: {
  device: Device | null
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab: string
}) {
  const [tab, setTab] = useState(initialTab)

  useEffect(() => {
    if (open) setTab(initialTab)
  }, [open, initialTab, device?.id])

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
                  <OverviewTab device={device} />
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
