import { type KeyboardEvent, useState } from "react"
import { Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function EditableList({
  items,
  onChange,
  placeholder,
  emptyLabel = "Nothing added yet.",
}: {
  items: string[]
  onChange: (items: string[]) => void
  placeholder: string
  emptyLabel?: string
}) {
  const [draft, setDraft] = useState("")

  // A plain <div>, not a <form> — this list already lives inside the page's outer
  // <form>, and HTML doesn't allow nested forms (the browser silently un-nests them,
  // which breaks submit handling for both).
  const add = () => {
    const value = draft.trim()
    if (!value || items.includes(value)) {
      setDraft("")
      return
    }
    onChange([...items, value])
    setDraft("")
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      add()
    }
  }

  const remove = (value: string) => {
    onChange(items.filter((item) => item !== value))
  }

  return (
    <div className="flex flex-col gap-2.5">
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">{emptyLabel}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {items.map((item) => (
            <li
              key={item}
              className="flex items-center justify-between gap-2 rounded-lg border border-surface-200 bg-surface-50 px-3 py-1.5 text-sm text-surface-800"
            >
              <span className="min-w-0 truncate">{item}</span>
              <button
                type="button"
                onClick={() => remove(item)}
                className="shrink-0 rounded-md p-1 text-surface-400 hover:bg-surface-200 hover:text-danger-600"
                title={`Remove ${item}`}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="h-8"
        />
        <Button type="button" variant="secondary" size="sm" disabled={!draft.trim()} onClick={add}>
          <Plus className="size-3.5" /> Add
        </Button>
      </div>
    </div>
  )
}
