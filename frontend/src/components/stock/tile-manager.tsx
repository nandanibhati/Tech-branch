import { useState } from "react"
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { TILE_ICONS, TILE_ICON_KEYS } from "@/lib/tile-icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { TONE_CLASSES, type Tone } from "@/components/stock/stat-tiles"
import { DEVICE_STATUS_META, type Device } from "@/types/device"
import {
  computeTileValue,
  describeMetric,
  formatTileValue,
  type TileConfig,
  type TileIconKey,
  type TileMetric,
} from "@/types/tiles"

const TONES: Tone[] = ["blue", "purple", "orange", "green", "cyan"]

const METRIC_TYPE_OPTIONS: { value: TileMetric["type"]; label: string }[] = [
  { value: "total", label: "All devices (total)" },
  { value: "status", label: "Status" },
  { value: "icloud", label: "iCloud Lock" },
  { value: "warranty", label: "Warranty" },
  { value: "dataWipe", label: "Data Wipe" },
  { value: "grade", label: "Grade" },
  { value: "soldTo", label: "Sold To Channel" },
  { value: "totalPurchaseCost", label: "Total Purchase Cost (£)" },
  { value: "dwfOverdue", label: "Data Wipe Overdue" },
]

function optionsForType(type: TileMetric["type"]): { value: string; label: string }[] {
  switch (type) {
    case "status":
      return Object.entries(DEVICE_STATUS_META).map(([value, meta]) => ({ value, label: meta.label }))
    case "icloud":
      return [
        { value: "LOCKED", label: "Locked" },
        { value: "UNLOCKED", label: "Unlocked" },
      ]
    case "warranty":
      return [
        { value: "In Warranty", label: "In Warranty" },
        { value: "Out of Warranty", label: "Out of Warranty" },
      ]
    case "dataWipe":
      return [
        { value: "DWP", label: "DWP" },
        { value: "DWF", label: "DWF" },
      ]
    case "grade":
      return ["A", "B", "C", "D", "E"].map((g) => ({ value: g, label: `Grade ${g}` }))
    case "soldTo":
      return ["eBay", "Back Market", "Facebook Marketplace", "Trade Shopkeeper", "Private Customer"].map((c) => ({
        value: c,
        label: c,
      }))
    case "total":
    case "totalPurchaseCost":
    case "dwfOverdue":
      return []
  }
}

function metricNeedsValue(type: TileMetric["type"]): boolean {
  return type !== "total" && type !== "totalPurchaseCost" && type !== "dwfOverdue"
}

function buildMetric(type: TileMetric["type"], value: string): TileMetric {
  if (!metricNeedsValue(type)) return { type } as TileMetric
  return { type, value } as TileMetric
}

interface FormState {
  label: string
  icon: TileIconKey
  tone: Tone
  metricType: TileMetric["type"]
  metricValue: string
}

const EMPTY_FORM: FormState = {
  label: "",
  icon: "Boxes",
  tone: "blue",
  metricType: "total",
  metricValue: "",
}

function formFromTile(tile: TileConfig): FormState {
  return {
    label: tile.label,
    icon: tile.icon,
    tone: tile.tone,
    metricType: tile.metric.type,
    metricValue: "value" in tile.metric ? tile.metric.value : "",
  }
}

export function TileManagerSheet({
  open,
  onOpenChange,
  tiles,
  onChange,
  devices,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tiles: TileConfig[]
  onChange: (tiles: TileConfig[]) => void
  devices: Device[]
}) {
  const [mode, setMode] = useState<"list" | "form">("list")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setMode("list")
      setEditingId(null)
    }
    onOpenChange(next)
  }

  const startAdd = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setMode("form")
  }

  const startEdit = (tile: TileConfig) => {
    setForm(formFromTile(tile))
    setEditingId(tile.id)
    setMode("form")
  }

  const handleDelete = (id: string) => {
    onChange(tiles.filter((t) => t.id !== id))
  }

  const handleMetricTypeChange = (type: TileMetric["type"]) => {
    const opts = optionsForType(type)
    setForm((prev) => ({ ...prev, metricType: type, metricValue: opts[0]?.value ?? "" }))
  }

  const handleSave = () => {
    const label = form.label.trim()
    if (!label) return
    if (metricNeedsValue(form.metricType) && !form.metricValue) return

    const metric = buildMetric(form.metricType, form.metricValue)
    const id = editingId ?? `tile-${Date.now()}`
    const next: TileConfig = { id, label, icon: form.icon, tone: form.tone, metric }

    onChange(editingId ? tiles.map((t) => (t.id === editingId ? next : t)) : [...tiles, next])
    setMode("list")
  }

  const previewMetric = buildMetric(form.metricType, form.metricValue)
  const previewValue =
    !metricNeedsValue(form.metricType) || form.metricValue
      ? formatTileValue(previewMetric, computeTileValue(devices, previewMetric))
      : "—"

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent widthClassName="w-full sm:max-w-md" className="p-0">
        {mode === "list" ? (
          <>
            <SheetHeader>
              <SheetTitle>Manage Stat Tiles</SheetTitle>
              <SheetDescription>Add, edit, or remove the summary cards shown above the stock table.</SheetDescription>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-6 py-4">
              {tiles.map((tile) => {
                const Icon = TILE_ICONS[tile.icon]
                const value = computeTileValue(devices, tile.metric)
                return (
                  <div
                    key={tile.id}
                    className="flex items-center gap-3 rounded-xl border border-surface-200 bg-card p-3 shadow-soft"
                  >
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm",
                        TONE_CLASSES[tile.tone].chip
                      )}
                    >
                      <Icon className="size-[18px] text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-surface-800">{tile.label}</div>
                      <div className="truncate text-xs text-surface-400">{describeMetric(tile.metric)}</div>
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-surface-700">
                      {formatTileValue(tile.metric, value)}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => startEdit(tile)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => handleDelete(tile.id)}>
                        <Trash2 className="size-3.5 text-danger-500" />
                      </Button>
                    </div>
                  </div>
                )
              })}
              {tiles.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">No tiles yet — add one below.</p>
              )}
            </div>

            <SheetFooter>
              <Button className="w-full" onClick={startAdd}>
                <Plus className="size-4" /> Add Tile
              </Button>
            </SheetFooter>
          </>
        ) : (
          <>
            <SheetHeader>
              <button
                type="button"
                onClick={() => setMode("list")}
                className="mb-1 flex items-center gap-1 text-xs font-medium text-surface-500 hover:text-surface-700"
              >
                <ArrowLeft className="size-3.5" /> Back to tiles
              </button>
              <SheetTitle>{editingId ? "Edit Tile" : "Add Tile"}</SheetTitle>
              <SheetDescription>Choose what this card counts, then pick a label, icon, and colour.</SheetDescription>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tile-label">Label</Label>
                <Input
                  id="tile-label"
                  value={form.label}
                  onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
                  placeholder="e.g. Ready to List"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tile-metric-type">Count</Label>
                <Select value={form.metricType} onValueChange={(v) => handleMetricTypeChange(v as TileMetric["type"])}>
                  <SelectTrigger id="tile-metric-type" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {METRIC_TYPE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {metricNeedsValue(form.metricType) && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="tile-metric-value">Where value equals</Label>
                  <Select value={form.metricValue} onValueChange={(v) => setForm((prev) => ({ ...prev, metricValue: v }))}>
                    <SelectTrigger id="tile-metric-value" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {optionsForType(form.metricType).map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <Label>Icon</Label>
                <div className="grid grid-cols-6 gap-2">
                  {TILE_ICON_KEYS.map((key) => {
                    const Icon = TILE_ICONS[key]
                    const selected = form.icon === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, icon: key }))}
                        className={cn(
                          "flex size-9 items-center justify-center rounded-lg border transition-colors",
                          selected
                            ? "border-brand-400 bg-brand-50 text-brand-700"
                            : "border-surface-200 text-surface-500 hover:bg-surface-100"
                        )}
                      >
                        <Icon className="size-4" />
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Colour</Label>
                <div className="flex items-center gap-2">
                  {TONES.map((tone) => {
                    const selected = form.tone === tone
                    return (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, tone }))}
                        className={cn(
                          "size-8 rounded-full bg-gradient-to-br shadow-sm transition-transform",
                          TONE_CLASSES[tone].chip,
                          selected && "ring-2 ring-brand-500 ring-offset-2"
                        )}
                      />
                    )
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-surface-200 bg-surface-50 p-3">
                <div className="text-[11px] font-medium tracking-wide text-surface-400 uppercase">Preview</div>
                <div className="mt-2 flex items-center gap-3">
                  <div
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br shadow-sm",
                      TONE_CLASSES[form.tone].chip
                    )}
                  >
                    {(() => {
                      const Icon = TILE_ICONS[form.icon]
                      return <Icon className="size-[18px] text-white" />
                    })()}
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-surface-900">{previewValue}</div>
                    <div className="text-xs text-surface-500">{form.label.trim() || "Untitled tile"}</div>
                  </div>
                </div>
              </div>
            </div>

            <SheetFooter>
              <Button variant="secondary" onClick={() => setMode("list")}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={!form.label.trim() || (metricNeedsValue(form.metricType) && !form.metricValue)}>
                Save Tile
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
