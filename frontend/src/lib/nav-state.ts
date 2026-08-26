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
