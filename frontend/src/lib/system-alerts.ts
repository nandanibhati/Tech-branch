import { useSyncExternalStore } from "react"

// A handful of background operations (e.g. auto-logging a sale's order) run fire-and-forget
// from inside a store, not from a page component, so they have no toast/form to report a
// failure into — previously those failures only went to console.error, which no one ever
// looks at, so a device could end up silently missing from Sales & Orders with zero visible
// sign anything went wrong. This is a tiny global queue any non-UI code can push into, paired
// with a banner mounted once in AppShell so it's visible from every page, not just whichever
// one happened to trigger the failure. Deliberately NOT like the per-page Toast component —
// those auto-dismiss after ~2.6s, which is wrong here: this needs a human to actually notice
// and act on it, so it stays up until manually dismissed.
export interface SystemAlert {
  id: number
  message: string
}

let alerts: SystemAlert[] = []
const listeners = new Set<() => void>()

function emitChange() {
  for (const fn of listeners) fn()
}

export function reportSystemAlert(message: string) {
  alerts = [...alerts, { id: Date.now() + Math.random(), message }]
  emitChange()
}

export function dismissSystemAlert(id: number) {
  alerts = alerts.filter((a) => a.id !== id)
  emitChange()
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function getSnapshot() {
  return alerts
}

function getServerSnapshot(): SystemAlert[] {
  return []
}

export function useSystemAlerts() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
