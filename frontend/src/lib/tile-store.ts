import type { TileConfig } from "@/types/tiles"

// The "Devices in Stock" tile used to compute a raw device-array-length total
// (`{ type: "total" }`) before it was changed to actually exclude sold/returned/
// parts_only devices (`{ type: "inStock" }`). That code change alone doesn't touch
// anyone's already-*saved* tile layout in localStorage, though — a user who'd ever
// customized tiles (or just loaded the page before that fix shipped) keeps the old
// "total" metric baked into their saved config forever, silently reverting the fix for
// them specifically. This one-time migration patches just that one metric in place,
// leaving the rest of their saved layout (order, other tiles) untouched.
const IN_STOCK_TILE_IDS = new Set(["tile-in-stock", "tile-dash-in-stock"])

function migrateTileConfigs(tiles: TileConfig[]): TileConfig[] {
  return tiles.map((t) =>
    IN_STOCK_TILE_IDS.has(t.id) && t.metric.type === "total" ? { ...t, metric: { type: "inStock" } } : t
  )
}

export function loadTileConfigs(storageKey: string, defaults: TileConfig[]): TileConfig[] {
  if (typeof window === "undefined") return defaults
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return migrateTileConfigs(parsed)
    }
  } catch {
    // fall through to defaults
  }
  return defaults
}

export function saveTileConfigs(storageKey: string, tiles: TileConfig[]) {
  localStorage.setItem(storageKey, JSON.stringify(tiles))
}
