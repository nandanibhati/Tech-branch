import { DEFAULT_TILE_CONFIGS, type TileConfig } from "@/types/tiles"

const STORAGE_KEY = "techbranch:stock-stat-tiles"

export function loadTileConfigs(): TileConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // fall through to defaults
  }
  return DEFAULT_TILE_CONFIGS
}

export function saveTileConfigs(tiles: TileConfig[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tiles))
}
