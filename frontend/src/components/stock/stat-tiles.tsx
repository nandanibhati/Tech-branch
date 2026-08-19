import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Sparkline } from "@/components/dashboard/sparkline"
import type { TileTone } from "@/types/tiles"

export type Tone = TileTone

// Exact values from the user's reference StatCard component — not an adapted/amplified
// version. Card background is a 160deg linear-gradient from the tone color at ~8% opacity
// (hex + "14" alpha suffix) to near-opaque white; a second, separate blurred circle
// (w-28 h-28, opacity-40, blur-2xl) sits in the top-right corner on top of that.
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
  onClick?: () => void
}

export function StatTile({ label, value, subtitle, trend, icon: Icon, tone, sparkline, onClick }: StatTileData) {
  const c = TONE_CLASSES[tone]
  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      className={cn(
        "group relative overflow-hidden rounded-[22px] border border-white/60 p-5 shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_20px_45px_-12px_rgba(30,41,59,0.14)] transition-all duration-300 hover:-translate-y-1 hover:border-white/90 hover:shadow-[0_28px_60px_-14px_rgba(30,41,59,0.20)]",
        onClick && "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      )}
      style={{ background: `linear-gradient(160deg, ${c.hex}14, rgba(255,255,255,0.85))` }}
    >
      <div
        className="absolute -top-10 -right-10 size-28 rounded-full opacity-40 blur-2xl transition-opacity group-hover:opacity-60"
        style={{ background: c.hex }}
      />
      <div className="relative flex items-start justify-between">
        <div
          className="flex size-10 items-center justify-center rounded-xl border bg-white/80 shadow-[0_4px_14px_rgba(0,0,0,0.08)]"
          style={{ borderColor: `${c.hex}33` }}
        >
          <Icon size={18} style={{ color: c.hex }} />
        </div>
        {trend && (
          <span
            className={cn(
              "flex items-center gap-0.5 text-xs font-semibold tabular-nums",
              trend.up ? "text-emerald-600" : "text-red-500"
            )}
          >
            {trend.up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {trend.value}
          </span>
        )}
      </div>
      <p className="relative mt-4 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
      <p className="relative mt-1 text-xs font-medium text-slate-600">{label}</p>
      {subtitle && <p className="relative mt-2 text-[10.5px] text-slate-400">{subtitle}</p>}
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
