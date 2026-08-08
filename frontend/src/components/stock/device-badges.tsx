import { Lock, LockOpen, ShieldCheck, ShieldOff } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { useSettingsStore } from "@/lib/settings-store"
import { statusLabel } from "@/lib/status-options"
import {
  DEVICE_STATUS_META,
  type Device,
  type DeviceStatus,
  type GradeLetter,
} from "@/types/device"

const TONE_VARIANT = {
  neutral: "default",
  info: "info",
  warning: "warning",
  success: "success",
  danger: "danger",
  brand: "brand",
} as const

export function StatusChip({ status }: { status: DeviceStatus }) {
  const { settings } = useSettingsStore()
  const meta = DEVICE_STATUS_META[status]
  return (
    <Badge variant={TONE_VARIANT[meta.tone]} className="rounded-full px-2.5">
      <span
        className={cn(
          "size-1.5 rounded-full",
          meta.tone === "success" && "bg-success-500",
          meta.tone === "warning" && "bg-warning-500",
          meta.tone === "danger" && "bg-danger-500",
          meta.tone === "info" && "bg-accent-blue-500",
          meta.tone === "brand" && "bg-brand-500",
          meta.tone === "neutral" && "bg-surface-400"
        )}
      />
      {statusLabel(settings, status)}
    </Badge>
  )
}

const GRADE_COLOR: Record<GradeLetter, string> = {
  A: "bg-success-500 text-white",
  B: "bg-accent-blue-500 text-white",
  C: "bg-warning-500 text-white",
  D: "bg-danger-500 text-white",
  E: "bg-surface-800 text-white",
}

export function GradeBadge({ grade }: { grade: Device["grade"] }) {
  return (
    <div className="inline-flex items-center overflow-hidden rounded-md border border-surface-200 shadow-sm">
      <span
        className={cn(
          "flex h-6 w-6 items-center justify-center text-xs font-semibold",
          GRADE_COLOR[grade.screen]
        )}
        title="Screen grade"
      >
        {grade.screen}
      </span>
      <span
        className={cn(
          "flex h-6 w-6 items-center justify-center text-xs font-semibold",
          GRADE_COLOR[grade.body]
        )}
        title="Body grade"
      >
        {grade.body}
      </span>
    </div>
  )
}

export function ICloudBadge({ status }: { status: Device["icloudStatus"] }) {
  const locked = status === "LOCKED"
  return (
    <Badge variant={locked ? "danger" : "success"} className="rounded-full">
      {locked ? <Lock className="size-3" /> : <LockOpen className="size-3" />}
      {locked ? "Locked" : "Unlocked"}
    </Badge>
  )
}

export function WarrantyBadge({ status }: { status: Device["warranty"] }) {
  const inWarranty = status === "In Warranty"
  return (
    <Badge variant={inWarranty ? "brand" : "outline"} className="rounded-full">
      {inWarranty ? <ShieldCheck className="size-3" /> : <ShieldOff className="size-3" />}
      {inWarranty ? "In Warranty" : "Out of Warranty"}
    </Badge>
  )
}

export function DataWipeBadge({ status }: { status: Device["dataWipeStatus"] }) {
  return (
    <Badge variant={status === "DWP" ? "success" : "warning"} className="font-mono">
      {status}
    </Badge>
  )
}
