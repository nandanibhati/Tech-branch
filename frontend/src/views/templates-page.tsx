"use client"

import { type FormEvent, useMemo, useState } from "react"
import { Check, Copy, FileText, Pencil, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Toast, type ToastState } from "@/components/ui/toast"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useSettingsStore } from "@/lib/settings-store"
import { useTemplateStore } from "@/lib/template-store"
import { cn } from "@/lib/utils"
import type { Template } from "@/types/template"

interface FormState {
  title: string
  content: string
  category: string
  createdBy: string
}

const EMPTY_FORM: FormState = { title: "", content: "", category: "General", createdBy: "" }

function formFromTemplate(t: Template): FormState {
  return { title: t.title, content: t.content, category: t.category || "General", createdBy: t.createdBy ?? "" }
}

function TemplateCard({
  template,
  onEdit,
  onDelete,
}: {
  template: Template
  onEdit: (t: Template) => void
  onDelete: (t: Template) => void
}) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(template.content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <div className="rounded-xl border border-surface-200 bg-card p-4 shadow-soft transition-shadow hover:shadow-medium">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-surface-900">{template.title}</h3>
          <Badge variant="default" className="mt-1">{template.category || "General"}</Badge>
        </div>
        <Button
          variant={copied ? "secondary" : "outline"}
          size="sm"
          onClick={copy}
          className={cn("shrink-0", copied && "border-success-500/30 bg-success-50 text-success-700")}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>

      <p className="mt-2.5 line-clamp-4 text-sm whitespace-pre-wrap text-surface-500">{template.content}</p>

      <div className="mt-4 flex items-center justify-between border-t border-surface-100 pt-3">
        <span className="text-xs text-surface-400">
          {template.createdBy ? `${template.createdBy} · ` : ""}
          {template.createdAt ? new Date(template.createdAt).toLocaleDateString("en-GB") : ""}
        </span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" title="Edit" onClick={() => onEdit(template)}>
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" title="Delete" onClick={() => onDelete(template)}>
            <Trash2 className="size-4 text-danger-600" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export function TemplatesPage() {
  const { templates, addTemplate, updateTemplate, removeTemplate } = useTemplateStore()
  const { settings } = useSettingsStore()
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const [categoryFilter, setCategoryFilter] = useState<string>("All")
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setSheetOpen(true)
  }

  const openEdit = (template: Template) => {
    setEditingId(template.id)
    setForm(formFromTemplate(template))
    setFormError(null)
    setSheetOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const title = form.title.trim()
    const content = form.content.trim()
    if (!title || !content) {
      setFormError("Title and content are required.")
      return
    }

    setSubmitting(true)
    try {
      if (editingId) {
        await updateTemplate(editingId, {
          title,
          content,
          category: form.category,
          createdBy: form.createdBy.trim() || undefined,
        })
        notify(`${title} updated.`)
      } else {
        await addTemplate({
          id: crypto.randomUUID(),
          title,
          content,
          category: form.category,
          createdBy: form.createdBy.trim() || undefined,
        })
        notify(`${title} added.`)
      }
      setSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save template.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (template: Template) => {
    if (!window.confirm(`Delete "${template.title}"? This can't be undone.`)) return
    try {
      await removeTemplate(template.id)
      notify(`${template.title} deleted.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete template.", "info")
    }
  }

  const filtered = useMemo(
    () =>
      categoryFilter === "All"
        ? templates
        : templates.filter((t) => (t.category || "General") === categoryFilter),
    [templates, categoryFilter]
  )

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Templates</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Reusable text for customer replies, refunds, and listings — {templates.length} saved.
            </p>
          </div>
          <Button onClick={openAdd}>
            <Plus className="size-4" /> New Template
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", ...settings.templateCategories].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategoryFilter(c)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                categoryFilter === c
                  ? "bg-brand-600 text-white"
                  : "bg-surface-100 text-surface-500 hover:bg-surface-200"
              )}
            >
              {c}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-surface-200 bg-card p-12 text-center shadow-soft">
            <FileText className="size-8 text-surface-300" />
            <p className="text-sm font-medium text-surface-600">No templates here yet.</p>
            <p className="text-xs text-muted-foreground">Create one to start reusing common replies.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
              <TemplateCard key={t.id} template={t} onEdit={openEdit} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>{editingId ? "Edit Template" : "New Template"}</SheetTitle>
              <SheetDescription>
                {editingId ? "Update this reusable text." : "Save text you'll want to reuse later."}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="templateTitle">Title *</Label>
                <Input
                  id="templateTitle"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="e.g. Late delivery apology"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="templateCategory">Category</Label>
                <Select value={form.category} onValueChange={(v) => set("category", v)}>
                  <SelectTrigger id="templateCategory" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {settings.templateCategories.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="templateContent">Content *</Label>
                <Textarea
                  id="templateContent"
                  rows={7}
                  value={form.content}
                  onChange={(e) => set("content", e.target.value)}
                  placeholder="Write the reusable text here…"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="templateCreatedBy">Your Name</Label>
                <Input
                  id="templateCreatedBy"
                  value={form.createdBy}
                  onChange={(e) => set("createdBy", e.target.value)}
                  placeholder="Optional"
                />
              </div>
              {formError && <p className="text-sm text-danger-600">{formError}</p>}
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : editingId ? "Save Changes" : "Create Template"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}