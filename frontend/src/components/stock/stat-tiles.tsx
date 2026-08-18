import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Sparkline } from "@/components/dashboard/sparkline"
import type { TileTone } from "@/types/tiles"

export type Tone = TileTone

// Reference: a light tint fading down to white (not two similar pale tones blended
// together, which read flat) with a bold, saturated icon glyph carrying the color instead.
// icon uses a vivid step of the tone's own hue family, fixing a pre-existing mismatch too
// (e.g. "purple" used to render a green icon via an unrelated semantic token).
export const TONE_CLASSES: Record<Tone, { bg: string; chip: string; icon: string; line: string }> = {
  blue: {
    bg: "from-tile-blue-from to-white",
    chip: "from-tile-blue-chip-from to-tile-blue-chip-to",
    icon: "text-[#3b6fd1]",
    line: "#7fa0d6",
  },
  purple: {
    bg: "from-tile-purple-from to-white",
    chip: "from-tile-purple-chip-from to-tile-purple-chip-to",
    icon: "text-[#8b5cb0]",
    line: "#a684c4",
  },
  orange: {
    bg: "from-tile-orange-from to-white",
    chip: "from-tile-orange-chip-from to-tile-orange-chip-to",
    icon: "text-[#c9791f]",
    line: "#d5915b",
  },
  green: {
    bg: "from-tile-green-from to-white",
    chip: "from-tile-green-chip-from to-tile-green-chip-to",
    icon: "text-[#3f9249]",
    line: "#72aa7a",
  },
  cyan: {
    bg: "from-tile-cyan-from to-white",
    chip: "from-tile-cyan-chip-from to-tile-cyan-chip-to",
    icon: "text-[#1b96a3]",
    line: "#63a3ad",
  },
}

export interface StatTileData {
  label: string
  value: string
  subtitle?: string
  trend?: { value: string; up: boolean }
  icon: LucideIcon
  tone: Tone
  sparkline?: number[]
}

export function StatTile({ label, value, subtitle, trend, icon: Icon, tone, sparkline }: StatTileData) {
  const c = TONE_CLASSES[tone]
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 shadow-soft",
        c.bg
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex size-11 items-center justify-center rounded-xl bg-white/90 shadow-sm">
          <Icon className={cn("size-5", c.icon)} strokeWidth={2.5} />
        </div>
        {trend && (
          <span
            className={cn(
              "flex items-center gap-0.5 rounded-full bg-white/70 px-1.5 py-0.5 text-[11px] font-semibold",
              trend.up ? "text-success-700" : "text-danger-600"
            )}
          >
            {trend.up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {trend.value}
          </span>
        )}
      </div>
      <div className="mt-4 text-2xl font-semibold text-surface-900">{value}</div>
      <div className="mt-0.5 text-[13px] font-medium text-surface-700">{label}</div>
      {subtitle && <div className="mt-0.5 text-xs text-surface-500">{subtitle}</div>}
      {sparkline && sparkline.length > 1 && (
        <div className="mt-2 -mb-1 -ml-1 opacity-90">
          <Sparkline data={sparkline} color={c.line} width={110} height={28} />
        </div>
      )}
    </div>
  )
}

export function StatTileRow({ tiles, columns = 4 }: { tiles: StatTileData[]; columns?: 4 | 5 }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3", columns === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4")}>
      {tiles.map((t) => (
        <StatTile key={t.label} {...t} />
      ))}
    </div>
  )
}
