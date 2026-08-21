"use client"

import { type FormEvent, useState } from "react"
import { NotebookPen, Pencil, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Toast, type ToastState } from "@/components/ui/toast"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { useNoteStore } from "@/lib/note-store"
import type { Note } from "@/types/note"

interface FormState {
  title: string
  content: string
  createdBy: string
}

const EMPTY_FORM: FormState = { title: "", content: "", createdBy: "" }

function formFromNote(n: Note): FormState {
  return { title: n.title, content: n.content, createdBy: n.createdBy ?? "" }
}

function NoteCard({ note, onEdit, onDelete }: { note: Note; onEdit: (n: Note) => void; onDelete: (n: Note) => void }) {
  return (
    <div className="flex flex-col rounded-xl border border-surface-200 bg-card p-4 shadow-soft transition-shadow hover:shadow-medium">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate text-sm font-semibold text-surface-900">{note.title}</h3>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" title="Edit" onClick={() => onEdit(note)}>
            <Pencil className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" title="Delete" onClick={() => onDelete(note)}>
            <Trash2 className="size-4 text-danger-600" />
          </Button>
        </div>
      </div>

      <p className="mt-2.5 line-clamp-6 flex-1 text-sm whitespace-pre-wrap text-surface-500">{note.content}</p>

      <div className="mt-4 border-t border-surface-100 pt-3 text-xs text-surface-400">
        {note.createdBy ? `${note.createdBy} · ` : ""}
        {note.createdAt ? new Date(note.createdAt).toLocaleDateString("en-GB") : ""}
      </div>
    </div>
  )
}

export function NotesPage() {
  const { notes, addNote, updateNote, removeNote } = useNoteStore()
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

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

  const openEdit = (note: Note) => {
    setEditingId(note.id)
    setForm(formFromNote(note))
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
        await updateNote(editingId, { title, content, createdBy: form.createdBy.trim() || undefined })
        notify(`${title} updated.`)
      } else {
        await addNote({ id: crypto.randomUUID(), title, content, createdBy: form.createdBy.trim() || undefined })
        notify(`${title} added.`)
      }
      setSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save note.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (note: Note) => {
    if (!window.confirm(`Delete "${note.title}"? This can't be undone.`)) return
    try {
      await removeNote(note.id)
      notify(`${note.title} deleted.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete note.", "info")
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Notes</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Shared notes and reminders for the team — {notes.length} saved.
            </p>
          </div>
          <Button onClick={openAdd}>
            <Plus className="size-4" /> New Note
          </Button>
        </div>

        {notes.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-surface-200 bg-card p-12 text-center shadow-soft">
            <NotebookPen className="size-8 text-surface-300" />
            <p className="text-sm font-medium text-surface-600">No notes yet.</p>
            <p className="text-xs text-muted-foreground">Jot down something the team should know.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {notes.map((n) => (
              <NoteCard key={n.id} note={n} onEdit={openEdit} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>{editingId ? "Edit Note" : "New Note"}</SheetTitle>
              <SheetDescription>
                {editingId ? "Update this note." : "Share something the team should know."}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="noteTitle">Title *</Label>
                <Input
                  id="noteTitle"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="e.g. Supplier delivery delayed"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="noteContent">Content *</Label>
                <Textarea
                  id="noteContent"
                  rows={7}
                  value={form.content}
                  onChange={(e) => set("content", e.target.value)}
                  placeholder="Write the note here…"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="noteCreatedBy">Your Name</Label>
                <Input
                  id="noteCreatedBy"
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
                {submitting ? "Saving…" : editingId ? "Save Changes" : "Create Note"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
