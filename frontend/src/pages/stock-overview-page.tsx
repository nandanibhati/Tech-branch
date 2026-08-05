import { useEffect, useMemo, useState } from "react"
import { Settings2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { OrdersDonut, type DonutSlice } from "@/components/dashboard/orders-donut"
import { StatTile } from "@/components/stock/stat-tiles"
import { TileManagerSheet } from "@/components/stock/tile-manager"
import { useDeviceStore } from "@/lib/device-store"
import { TILE_ICONS } from "@/lib/tile-icons"
import { loadTileConfigs, saveTileConfigs } from "@/lib/tile-store"
import { computeTileValue, formatTileValue, type TileConfig } from "@/types/tiles"
import type { GradeLetter } from "@/types/device"

const OVERVIEW_TILES_STORAGE_KEY = "techbranch:stock-overview-tiles"

const OVERVIEW_DEFAULT_TILES: TileConfig[] = [
  { id: "ov-total", label: "Total Devices", icon: "Boxes", tone: "blue", metric: { type: "total" } },
  { id: "ov-ready", label: "Ready to Sell", icon: "Tag", tone: "green", metric: { type: "status", value: "ready_to_list" } },
  { id: "ov-repair", label: "Under Repair", icon: "Wrench", tone: "purple", metric: { type: "status", value: "in_repair" } },
  { id: "ov-qc", label: "QC Pending", icon: "ShieldCheck", tone: "cyan", metric: { type: "status", value: "ready_for_qc" } },
  { id: "ov-reserved", label: "Reserved", icon: "Clock", tone: "orange", metric: { type: "status", value: "reserved" } },
  { id: "ov-sold", label: "Sold", icon: "PackageCheck", tone: "green", metric: { type: "status", value: "sold" } },
  { id: "ov-scrap", label: "Scrap", icon: "ShieldOff", tone: "orange", metric: { type: "status", value: "scrap" } },
]

// Same fixed categorical order already used for Orders by Channel, reused here for consistency.
const CATEGORY_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#4a3aa7"]
const FALLBACK_COLOR = "#8b899f"

const GRADE_COLORS: Record<GradeLetter, string> = {
  A: "#10b981",
  B: "#2f7bf6",
  C: "#f59e0b",
  D: "#ef4444",
}

function CardShell({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft">{children}</div>
}

export function StockOverviewPage() {
  const { devices } = useDeviceStore()
  const [tileConfigs, setTileConfigs] = useState<TileConfig[]>(() =>
    loadTileConfigs(OVERVIEW_TILES_STORAGE_KEY, OVERVIEW_DEFAULT_TILES)
  )
  const [tileManagerOpen, setTileManagerOpen] = useState(false)

  useEffect(() => {
    saveTileConfigs(OVERVIEW_TILES_STORAGE_KEY, tileConfigs)
  }, [tileConfigs])

  const brandSlices: DonutSlice[] = useMemo(() => {
    const counts = new Map<string, number>()
    for (const d of devices) counts.set(d.manufacturer, (counts.get(d.manufacturer) ?? 0) + 1)
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], i) => ({ label, value, color: CATEGORY_COLORS[i] ?? FALLBACK_COLOR }))
  }, [devices])

  const gradeSlices: DonutSlice[] = useMemo(() => {
    const counts = new Map<GradeLetter, number>()
    for (const d of devices) counts.set(d.grade.screen, (counts.get(d.grade.screen) ?? 0) + 1)
    return (["A", "B", "C", "D"] as GradeLetter[])
      .filter((g) => counts.has(g))
      .map((g) => ({ label: `Grade ${g}`, value: counts.get(g)!, color: GRADE_COLORS[g] }))
  }, [devices])

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Stock Overview</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">Analytics across your entire device catalog.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setTileManagerOpen(true)}>
            <Settings2 className="size-4" /> Customize Tiles
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {tileConfigs.map((t) => (
            <StatTile
              key={t.id}
              label={t.label}
              value={formatTileValue(t.metric, computeTileValue(devices, t.metric))}
              icon={TILE_ICONS[t.icon]}
              tone={t.tone}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CardShell>
            <h3 className="mb-3 text-sm font-semibold text-surface-900">Brand Distribution</h3>
            {brandSlices.length ? (
              <OrdersDonut slices={brandSlices} centerLabel="Devices" />
            ) : (
              <p className="text-sm text-muted-foreground">No devices in stock yet.</p>
            )}
          </CardShell>

          <CardShell>
            <h3 className="mb-3 text-sm font-semibold text-surface-900">Grade Distribution</h3>
            {gradeSlices.length ? (
              <OrdersDonut slices={gradeSlices} centerLabel="Devices" />
            ) : (
              <p className="text-sm text-muted-foreground">No devices in stock yet.</p>
            )}
          </CardShell>
        </div>
      </div>

      <TileManagerSheet
        open={tileManagerOpen}
        onOpenChange={setTileManagerOpen}
        tiles={tileConfigs}
        onChange={setTileConfigs}
        devices={devices}
      />
    </ScrollArea>
  )
}
