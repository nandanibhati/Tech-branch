import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"

interface FilterOption {
  value: string
  label: string
}

export function FilterPopover({
  label,
  options,
  selected,
  onChange,
}: {
  label: string
  options: FilterOption[]
  selected: string[]
  onChange: (values: string[]) => void
}) {
  const toggle = (value: string) => {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value])
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={selected.length ? "secondary" : "outline"}
          size="sm"
          className={cn(selected.length && "border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100")}
        >
          {label}
          {selected.length > 0 && (
            <span className="ml-0.5 rounded-full bg-brand-600 px-1.5 py-0 text-[11px] font-semibold text-white">
              {selected.length}
            </span>
          )}
          <ChevronDown className="size-3.5 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="start">
        <div className="flex items-center justify-between px-1 pb-1.5">
          <span className="text-xs font-semibold text-surface-500 uppercase">{label}</span>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Clear
            </button>
          )}
        </div>
        <Separator className="mb-1.5" />
        <div className="thin-scrollbar flex max-h-64 flex-col gap-0.5 overflow-y-auto">
          {options.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-100"
            >
              <Checkbox checked={selected.includes(opt.value)} onCheckedChange={() => toggle(opt.value)} />
              {opt.label}
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function DateRangePopover({
  label,
  from,
  to,
  onChange,
}: {
  label: string
  from?: string
  to?: string
  onChange: (from?: string, to?: string) => void
}) {
  const active = Boolean(from || to)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={active ? "secondary" : "outline"}
          size="sm"
          className={cn(active && "border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100")}
        >
          {label}
          <ChevronDown className="size-3.5 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <div className="flex items-center justify-between pb-2">
          <span className="text-xs font-semibold text-surface-500 uppercase">{label}</span>
          {active && (
            <button
              type="button"
              onClick={() => onChange(undefined, undefined)}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-xs text-surface-500">
            From
            <input
              type="date"
              value={from ?? ""}
              onChange={(e) => onChange(e.target.value || undefined, to)}
              className="h-8 rounded-md border border-input bg-card px-2 text-sm text-surface-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-ring/40"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-surface-500">
            To
            <input
              type="date"
              value={to ?? ""}
              onChange={(e) => onChange(from, e.target.value || undefined)}
              className="h-8 rounded-md border border-input bg-card px-2 text-sm text-surface-800 outline-none focus:border-brand-400 focus:ring-2 focus:ring-ring/40"
            />
          </label>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function RangePopover({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  value: [number, number]
  onChange: (value: [number, number]) => void
}) {
  const active = value[0] > min || value[1] < max
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={active ? "secondary" : "outline"}
          size="sm"
          className={cn(active && "border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100")}
        >
          {label}
          <ChevronDown className="size-3.5 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-3" align="start">
        <div className="flex items-center justify-between pb-2">
          <span className="text-xs font-semibold text-surface-500 uppercase">{label}</span>
          {active && (
            <button
              type="button"
              onClick={() => onChange([min, max])}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <input
            type="number"
            min={min}
            max={value[1]}
            value={value[0]}
            onChange={(e) => onChange([Number(e.target.value), value[1]])}
            className="h-8 w-full rounded-md border border-input bg-card px-2 outline-none focus:border-brand-400 focus:ring-2 focus:ring-ring/40"
          />
          <span className="text-surface-400">–</span>
          <input
            type="number"
            min={value[0]}
            max={max}
            value={value[1]}
            onChange={(e) => onChange([value[0], Number(e.target.value)])}
            className="h-8 w-full rounded-md border border-input bg-card px-2 outline-none focus:border-brand-400 focus:ring-2 focus:ring-ring/40"
          />
        </div>
        <div className="mt-1.5 text-[11px] text-surface-400">Battery health % range</div>
      </PopoverContent>
    </Popover>
  )
}
