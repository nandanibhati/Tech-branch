import { EMPTY_FILTERS, type StockFilters } from "@/types/filters"

// Session-scoped (not localStorage like tile configs) — filters are "current view state,"
// not a saved preference, so they should survive navigating away and back within the same
// session but not linger into a fresh visit days later.
const FILTERS_KEY = "techbranch:stock-filters"
const SEARCH_KEY = "techbranch:stock-search"
const PAGE_KEY = "techbranch:stock-page"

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

// The table's pageIndex was purely local component state, so navigating away (e.g. to
// Repair) and back unmounted/remounted it back to page 1 every time, even mid-scroll
// through a long list — same "current view state should survive leaving and coming back
// within a session" reasoning as filters/search above.
export function loadStockPage(): number {
  if (typeof window === "undefined") return 0
  try {
    return Number(sessionStorage.getItem(PAGE_KEY)) || 0
  } catch {
    return 0
  }
}

export function saveStockPage(pageIndex: number) {
  sessionStorage.setItem(PAGE_KEY, String(pageIndex))
}
