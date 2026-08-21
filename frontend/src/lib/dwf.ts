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
 * null means this device has no data-wipe activity to show at all — currently DWP but
 * with neither a recorded wipe date nor a deadline it ever passed through (e.g. it was
 * never really tracked through the workflow) — it shouldn't show up in the tracker.
 */
export function dwfState(
  device: Pick<Device, "dataWipeStatus" | "dataWipeDeadline" | "dataWipeDate">
): DwfState | null {
  if (device.dataWipeStatus === "DWP") return device.dataWipeDate || device.dataWipeDeadline ? "done" : null
  if (!device.dataWipeDeadline) return "pending"
  return daysUntilDeadline(device.dataWipeDeadline) < 0 ? "overdue" : "pending"
}

export function isDwfOverdue(
  device: Pick<Device, "dataWipeStatus" | "dataWipeDeadline" | "dataWipeDate">
): boolean {
  return dwfState(device) === "overdue"
}
