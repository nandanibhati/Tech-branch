import { useState } from "react"

import { cn } from "@/lib/utils"

export interface DonutSlice {
  label: string
  value: number
  color: string
}

const SIZE = 200
const CENTER = SIZE / 2
const OUTER_R = 88
const INNER_R = 56
const GAP_DEG = 2.5

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeSegment(startAngle: number, endAngle: number) {
  const outerStart = polarToCartesian(CENTER, CENTER, OUTER_R, endAngle)
  const outerEnd = polarToCartesian(CENTER, CENTER, OUTER_R, startAngle)
  const innerStart = polarToCartesian(CENTER, CENTER, INNER_R, startAngle)
  const innerEnd = polarToCartesian(CENTER, CENTER, INNER_R, endAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${OUTER_R} ${OUTER_R} 0 ${largeArc} 0 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    `A ${INNER_R} ${INNER_R} 0 ${largeArc} 1 ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    "Z",
  ].join(" ")
}

export function OrdersDonut({
  slices,
  centerLabel,
  legendValue = "percent",
}: {
  slices: DonutSlice[]
  centerLabel: string
  legendValue?: "percent" | "count"
}) {
  const [hovered, setHovered] = useState<number | null>(null)
  const total = slices.reduce((s, d) => s + d.value, 0)

  let cursor = 0
  const segments = slices.map((slice) => {
    const fraction = total === 0 ? 0 : slice.value / total
    const sweep = fraction * 360
    const start = cursor + GAP_DEG / 2
    const end = cursor + sweep - GAP_DEG / 2
    cursor += sweep
    return { ...slice, start: Math.min(start, end), end: Math.max(start, end), pct: fraction * 100 }
  })

  return (
    <div className="flex min-w-0 items-center gap-6">
      <div className="relative shrink-0">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={168} height={168}>
          {segments.map((seg, i) => (
            <path
              key={seg.label}
              d={describeSegment(seg.start, seg.end)}
              fill={seg.color}
              opacity={hovered === null || hovered === i ? 1 : 0.45}
              className="cursor-pointer transition-opacity"
              onPointerEnter={() => setHovered(i)}
              onPointerLeave={() => setHovered(null)}
            >
              <title>
                {seg.label}: {seg.value} ({seg.pct.toFixed(1)}%)
              </title>
            </path>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-surface-900">{total}</span>
          <span className="text-[11px] text-muted-foreground">{centerLabel}</span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {segments.map((seg, i) => (
          <div
            key={seg.label}
            className={cn(
              "flex items-center justify-between gap-3 rounded-md px-1.5 py-1 text-sm transition-colors",
              hovered === i && "bg-surface-100"
            )}
            onPointerEnter={() => setHovered(i)}
            onPointerLeave={() => setHovered(null)}
          >
            <span className="flex min-w-0 items-center gap-2 text-surface-600">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="truncate">{seg.label}</span>
            </span>
            <span className="shrink-0 font-medium text-surface-800 tabular-nums">
              {legendValue === "count" ? seg.value : `${seg.pct.toFixed(1)}%`}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
