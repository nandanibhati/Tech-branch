import type { Device } from "@/types/device"

export type DwfState = "overdue" | "pending" | "done"

function todayStr(): string {
  return new Date().toISOString().slice(0, 10)
}

export function addDaysFromToday(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Days remaining until the deadline; negative once it's overdue. */
export function daysUntilDeadline(deadline: string): number {
  const ms = new Date(deadline).getTime() - new Date(todayStr()).getTime()
  return Math.round(ms / (1000 * 60 * 60 * 24))
}

/**
 * null means this device has never gone through a DWF deadline (currently DWP and no
 * deadline was ever set) — it shouldn't show up in the tracker at all.
 */
export function dwfState(device: Pick<Device, "dataWipeStatus" | "dataWipeDeadline">): DwfState | null {
  if (device.dataWipeStatus === "DWP") return device.dataWipeDeadline ? "done" : null
  if (!device.dataWipeDeadline) return "pending"
  return daysUntilDeadline(device.dataWipeDeadline) < 0 ? "overdue" : "pending"
}

export function isDwfOverdue(device: Pick<Device, "dataWipeStatus" | "dataWipeDeadline">): boolean {
  return dwfState(device) === "overdue"
}
