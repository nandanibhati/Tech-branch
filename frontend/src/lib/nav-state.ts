import { useSyncExternalStore } from "react"

// react-router's `navigate(path, { state })` / `useLocation().state` let a page hand a bit
// of one-time data to the page it's navigating to. next/navigation has no equivalent, so this
// is a tiny in-memory relay: push before navigating, pop once on the receiving page. Values
// are read once and discarded, matching how the react-router `state` usages here behaved.
const store = new Map<string, unknown>()
// A push only reliably lands on a mount-only effect if the target page actually remounts —
// which doesn't happen when the receiving page is already the current route (e.g. searching
// from the Topbar while already on /stock: router.push("/stock") is a no-op navigation, so
// the mount effect never re-fires and the pushed value sits unread). Listeners let an
// already-mounted page react to a push immediately instead of relying on remount.
const listeners = new Set<() => void>()

export const NAV_STATE_KEYS = {
  fromPurchaseOrder: "fromPurchaseOrder",
  addedDeviceLabel: "addedDeviceLabel",
  presetFilters: "presetFilters",
  presetSearch: "presetSearch",
} as const

export function pushNavState<T>(key: string, value: T) {
  store.set(key, value)
  for (const fn of listeners) fn()
}

export function popNavState<T>(key: string): T | undefined {
  const value = store.get(key) as T | undefined
  store.delete(key)
  return value
}

export function subscribeNavState(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

// The Topbar search box used to only ever hand off to the Stock List (pushNavState +
// navigate to /stock) — searching from any other page (Repair, Awaiting Inspection, Data
// Wipe) silently did nothing useful there, since those pages had no way to receive it. This
// is a live, shared value instead of a one-time handoff: the Topbar's input and each
// search-aware page's own input both read/write the same value via useLiveSearch, so typing
// in either one filters whichever page is currently open, no navigation required.
let liveSearchTerm = ""
const liveSearchListeners = new Set<() => void>()

function setLiveSearchValue(term: string) {
  liveSearchTerm = term
  for (const fn of liveSearchListeners) fn()
}

function subscribeLiveSearch(fn: () => void) {
  liveSearchListeners.add(fn)
  return () => {
    liveSearchListeners.delete(fn)
  }
}

function getLiveSearchSnapshot() {
  return liveSearchTerm
}

function getLiveSearchServerSnapshot() {
  return ""
}

export function useLiveSearch(): [string, (term: string) => void] {
  const term = useSyncExternalStore(subscribeLiveSearch, getLiveSearchSnapshot, getLiveSearchServerSnapshot)
  return [term, setLiveSearchValue]
}
