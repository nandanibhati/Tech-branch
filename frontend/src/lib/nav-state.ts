// react-router's `navigate(path, { state })` / `useLocation().state` let a page hand a bit
// of one-time data to the page it's navigating to. next/navigation has no equivalent, so this
// is a tiny in-memory relay: push before navigating, pop once on the receiving page. Values
// are read once and discarded, matching how the react-router `state` usages here behaved.
const store = new Map<string, unknown>()

export const NAV_STATE_KEYS = {
  fromPurchaseOrder: "fromPurchaseOrder",
  addedDeviceLabel: "addedDeviceLabel",
  presetFilters: "presetFilters",
  presetSearch: "presetSearch",
} as const

export function pushNavState<T>(key: string, value: T) {
  store.set(key, value)
}

export function popNavState<T>(key: string): T | undefined {
  const value = store.get(key) as T | undefined
  store.delete(key)
  return value
}
