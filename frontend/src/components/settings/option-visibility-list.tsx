import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"

export interface VisibilityOption {
  value: string
  defaultLabel: string
}

export function OptionVisibilityList({
  options,
  hidden,
  onHiddenChange,
  labels,
  onLabelsChange,
}: {
  options: VisibilityOption[]
  hidden: string[]
  onHiddenChange: (hidden: string[]) => void
  labels?: Record<string, string>
  onLabelsChange?: (labels: Record<string, string>) => void
}) {
  const toggle = (value: string, visible: boolean) => {
    onHiddenChange(visible ? hidden.filter((v) => v !== value) : [...hidden, value])
  }

  const setLabel = (value: string, label: string) => {
    if (!onLabelsChange) return
    const next = { ...labels }
    if (!label.trim() || label.trim() === options.find((o) => o.value === value)?.defaultLabel) {
      delete next[value]
    } else {
      next[value] = label
    }
    onLabelsChange(next)
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {options.map((option) => {
        const visible = !hidden.includes(option.value)
        return (
          <li
            key={option.value}
            className="flex items-center gap-3 rounded-lg border border-surface-200 bg-surface-50 px-3 py-1.5"
          >
            <Switch checked={visible} onCheckedChange={(v) => toggle(option.value, v)} />
            {onLabelsChange ? (
              <Input
                value={labels?.[option.value] ?? option.defaultLabel}
                onChange={(e) => setLabel(option.value, e.target.value)}
                className={"h-7 flex-1 border-transparent bg-transparent px-1.5 shadow-none " + (visible ? "" : "text-muted-foreground line-through")}
              />
            ) : (
              <span className={"flex-1 text-sm " + (visible ? "text-surface-800" : "text-muted-foreground line-through")}>
                {option.defaultLabel}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
