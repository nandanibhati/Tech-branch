import type { TileConfig } from "@/types/tiles"

export function loadTileConfigs(storageKey: string, defaults: TileConfig[]): TileConfig[] {
  if (typeof window === "undefined") return defaults
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // fall through to defaults
  }
  return defaults
}

export function saveTileConfigs(storageKey: string, tiles: TileConfig[]) {
  localStorage.setItem(storageKey, JSON.stringify(tiles))
}
