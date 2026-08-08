import { DEVICE_STATUS_META, type DataWipeStatus, type DeviceStatus, type GradeLetter } from "@/types/device"
import type { Settings } from "@/types/settings"

const ALL_GRADES: GradeLetter[] = ["A", "B", "C", "D", "E"]
const ALL_DATA_WIPE_STATUSES: DataWipeStatus[] = ["DWP", "DWF"]
const ALL_WARRANTY_STATUSES: Settings["defaultWarranty"][] = ["In Warranty", "Out of Warranty"]

export function statusLabel(settings: Settings, status: DeviceStatus): string {
  return settings.statusLabels?.[status] ?? DEVICE_STATUS_META[status].label
}

export function visibleStatuses(settings: Settings): DeviceStatus[] {
  return (Object.keys(DEVICE_STATUS_META) as DeviceStatus[]).filter((s) => !settings.hiddenStatuses?.includes(s))
}

export function visibleStatusOptions(settings: Settings): { value: DeviceStatus; label: string }[] {
  return visibleStatuses(settings).map((value) => ({ value, label: statusLabel(settings, value) }))
}

export function visibleGrades(settings: Settings): GradeLetter[] {
  return ALL_GRADES.filter((g) => !settings.hiddenGrades?.includes(g))
}

export function visibleDataWipeStatuses(settings: Settings): DataWipeStatus[] {
  return ALL_DATA_WIPE_STATUSES.filter((v) => !settings.hiddenDataWipeStatuses?.includes(v))
}

export function visibleWarrantyStatuses(settings: Settings): Settings["defaultWarranty"][] {
  return ALL_WARRANTY_STATUSES.filter((v) => !settings.hiddenWarrantyStatuses?.includes(v))
}
