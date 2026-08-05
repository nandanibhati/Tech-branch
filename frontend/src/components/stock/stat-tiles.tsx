import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

type Tone = "blue" | "purple" | "orange" | "green"

const TONE_CLASSES: Record<Tone, { bg: string; chip: string; text: string }> = {
  blue: {
    bg: "from-tile-blue-from to-tile-blue-to",
    chip: "from-tile-blue-chip-from to-tile-blue-chip-to",
    text: "text-accent-blue-600",
  },
  purple: {
    bg: "from-tile-purple-from to-tile-purple-to",
    chip: "from-tile-purple-chip-from to-tile-purple-chip-to",
    text: "text-brand-700",
  },
  orange: {
    bg: "from-tile-orange-from to-tile-orange-to",
    chip: "from-tile-orange-chip-from to-tile-orange-chip-to",
    text: "text-warning-700",
  },
  green: {
    bg: "from-tile-green-from to-tile-green-to",
    chip: "from-tile-green-chip-from to-tile-green-chip-to",
    text: "text-success-700",
  },
}

export interface StatTileData {
  label: string
  value: string
  trend?: { value: string; up: boolean }
  icon: LucideIcon
  tone: Tone
}

export function StatTile({ label, value, trend, icon: Icon, tone }: StatTileData) {
  const c = TONE_CLASSES[tone]
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-gradient-to-br p-4 shadow-soft",
        c.bg
      )}
    >
      <div className="flex items-start justify-between">
        <div className={cn("flex size-9 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm", c.chip)}>
          <Icon className="size-[18px] text-white" />
        </div>
        {trend && (
          <span
            className={cn(
              "flex items-center gap-0.5 rounded-full bg-white/60 px-1.5 py-0.5 text-[11px] font-semibold",
              trend.up ? "text-success-700" : "text-danger-600"
            )}
          >
            {trend.up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {trend.value}
          </span>
        )}
      </div>
      <div className="mt-3 text-2xl font-semibold text-surface-900">{value}</div>
      <div className={cn("mt-0.5 text-[13px] font-medium", c.text)}>{label}</div>
    </div>
  )
}

export function StatTileRow({ tiles }: { tiles: StatTileData[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <StatTile key={t.label} {...t} />
      ))}
    </div>
  )
}
