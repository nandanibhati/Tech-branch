import { useMemo, useRef, useState } from "react"

import { formatGBP } from "@/lib/format"

export interface SalesOrdersPoint {
  label: string
  date: string
  sales: number
  orders: number
}

const SALES_COLOR = "#7fa0d6"
const ORDERS_COLOR = "#a684c4"

const WIDTH = 560
const HEIGHT = 220
const PAD_L = 8
const PAD_R = 54
const PAD_T = 16
const PAD_B = 28

export function SalesOrdersChart({ data }: { data: SalesOrdersPoint[] }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const plotW = WIDTH - PAD_L - PAD_R
  const plotH = HEIGHT - PAD_T - PAD_B

  const salesMax = Math.max(...data.map((d) => d.sales), 1)
  const ordersMax = Math.max(...data.map((d) => d.orders), 1)

  const xAt = (i: number) => PAD_L + (i / (data.length - 1)) * plotW
  const yAtPct = (pct: number) => PAD_T + plotH - (pct / 100) * plotH

  const salesPoints = data.map((d, i) => [xAt(i), yAtPct((d.sales / salesMax) * 100)] as const)
  const ordersPoints = data.map((d, i) => [xAt(i), yAtPct((d.orders / ordersMax) * 100)] as const)

  const salesPath = useMemo(() => toPath(salesPoints), [salesPoints])
  const ordersPath = useMemo(() => toPath(ordersPoints), [ordersPoints])

  const handleMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * WIDTH
    const idx = Math.round(((relX - PAD_L) / plotW) * (data.length - 1))
    setHoverIndex(Math.min(data.length - 1, Math.max(0, idx)))
  }

  const active = hoverIndex !== null ? data[hoverIndex] : null
  const activeX = hoverIndex !== null ? xAt(hoverIndex) : null

  const gridLines = [0, 25, 50, 75, 100]

  const lastSales = data[data.length - 1]

  return (
    <div className="relative">
      <div className="mb-3 flex items-center gap-4 text-xs">
        <LegendKey color={SALES_COLOR} label="Sales (£)" />
        <LegendKey color={ORDERS_COLOR} label="Orders" />
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full touch-none select-none"
        onPointerMove={handleMove}
        onPointerLeave={() => setHoverIndex(null)}
      >
        {gridLines.map((pct) => (
          <line
            key={pct}
            x1={PAD_L}
            x2={WIDTH - PAD_R}
            y1={yAtPct(pct)}
            y2={yAtPct(pct)}
            stroke="var(--color-surface-200)"
            strokeWidth={1}
          />
        ))}

        {data.map((d, i) => (
          <text
            key={d.label}
            x={xAt(i)}
            y={HEIGHT - 8}
            textAnchor="middle"
            className="fill-surface-400"
            fontSize={10}
          >
            {d.label}
          </text>
        ))}

        {activeX !== null && (
          <line x1={activeX} x2={activeX} y1={PAD_T} y2={PAD_T + plotH} stroke="var(--color-surface-300)" strokeWidth={1} />
        )}

        <path d={salesPath} fill="none" stroke={SALES_COLOR} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={ordersPath} fill="none" stroke={ORDERS_COLOR} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

        {hoverIndex !== null && (
          <>
            <circle cx={salesPoints[hoverIndex][0]} cy={salesPoints[hoverIndex][1]} r={4} fill={SALES_COLOR} stroke="white" strokeWidth={2} />
            <circle cx={ordersPoints[hoverIndex][0]} cy={ordersPoints[hoverIndex][1]} r={4} fill={ORDERS_COLOR} stroke="white" strokeWidth={2} />
          </>
        )}

        <circle cx={salesPoints[salesPoints.length - 1][0]} cy={salesPoints[salesPoints.length - 1][1]} r={3.5} fill={SALES_COLOR} stroke="white" strokeWidth={1.5} />
        <circle cx={ordersPoints[ordersPoints.length - 1][0]} cy={ordersPoints[ordersPoints.length - 1][1]} r={3.5} fill={ORDERS_COLOR} stroke="white" strokeWidth={1.5} />

        <text x={WIDTH - PAD_R + 8} y={salesPoints[salesPoints.length - 1][1] + 3} fontSize={11} className="fill-surface-600" fontWeight={600}>
          {formatGBP(lastSales.sales)}
        </text>
        <text x={WIDTH - PAD_R + 8} y={ordersPoints[ordersPoints.length - 1][1] + 3} fontSize={11} className="fill-surface-600" fontWeight={600}>
          {lastSales.orders}
        </text>
      </svg>

      {active && activeX !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-lg border border-surface-200 bg-surface-900 px-3 py-2 text-xs text-white shadow-elevated"
          style={{ left: `${(activeX / WIDTH) * 100}%` }}
        >
          <div className="mb-1 font-medium text-white/70">{active.date}</div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: SALES_COLOR }} />
            <span className="font-semibold tabular-nums">{formatGBP(active.sales)}</span>
            <span className="text-white/60">Sales</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: ORDERS_COLOR }} />
            <span className="font-semibold tabular-nums">{active.orders}</span>
            <span className="text-white/60">Orders</span>
          </div>
        </div>
      )}
    </div>
  )
}

function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-surface-600">
      <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  )
}

function toPath(points: readonly (readonly [number, number])[]) {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ")
}
