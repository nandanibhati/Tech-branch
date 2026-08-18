import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Sparkline } from "@/components/dashboard/sparkline"
import type { TileTone } from "@/types/tiles"

export type Tone = TileTone

// Ported technique (not just color values) from a reference dashboard: the card itself
// stays a light neutral surface — the color comes from a blurred glow blob tucked in one
// corner (a solid hue at low opacity + heavy blur) plus a fully-saturated icon, not a
// gradient wash across the whole tile.
export const TONE_CLASSES: Record<Tone, { hex: string; line: string }> = {
  blue: { hex: "#2563eb", line: "#7fa0d6" },
  purple: { hex: "#9333ea", line: "#a684c4" },
  orange: { hex: "#f59e0b", line: "#d5915b" },
  green: { hex: "#22c55e", line: "#72aa7a" },
  cyan: { hex: "#0891b2", line: "#63a3ad" },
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
    <div className="group relative overflow-hidden rounded-2xl border border-surface-200 bg-card p-5 shadow-soft transition-shadow hover:shadow-medium">
      <div
        className="absolute -top-10 -right-10 size-28 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-60"
        style={{ background: c.hex }}
      />
      <div className="relative flex items-start justify-between">
        <div
          className="flex size-10 items-center justify-center rounded-xl border bg-white/90 shadow-sm"
          style={{ borderColor: `${c.hex}33` }}
        >
          <Icon className="size-[18px]" style={{ color: c.hex }} strokeWidth={2} />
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
      <div className="relative mt-4 text-2xl font-semibold tracking-tight text-surface-900">{value}</div>
      <div className="relative mt-1 text-[13px] font-medium text-surface-600">{label}</div>
      {subtitle && <div className="relative mt-1 text-xs text-surface-400">{subtitle}</div>}
      {sparkline && sparkline.length > 1 && (
        <div className="relative mt-2 -mb-1 -ml-1 opacity-90">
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
