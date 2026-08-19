import { EMPTY_FILTERS, type StockFilters } from "@/types/filters"

// Session-scoped (not localStorage like tile configs) — filters are "current view state,"
// not a saved preference, so they should survive navigating away and back within the same
// session but not linger into a fresh visit days later.
const FILTERS_KEY = "techbranch:stock-filters"
const SEARCH_KEY = "techbranch:stock-search"

export function loadStockFilters(): StockFilters {
  if (typeof window === "undefined") return EMPTY_FILTERS
  try {
    const raw = sessionStorage.getItem(FILTERS_KEY)
    if (raw) return { ...EMPTY_FILTERS, ...JSON.parse(raw) }
  } catch {
    // fall through to defaults
  }
  return EMPTY_FILTERS
}

export function saveStockFilters(filters: StockFilters) {
  sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filters))
}

export function loadStockSearch(): string {
  if (typeof window === "undefined") return ""
  try {
    return sessionStorage.getItem(SEARCH_KEY) ?? ""
  } catch {
    return ""
  }
}

export function saveStockSearch(search: string) {
  sessionStorage.setItem(SEARCH_KEY, search)
}
