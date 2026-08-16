import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { ErrorScreen, LoadingScreen } from "@/components/layout/status-screen"
import { notesApi } from "@/lib/api"
import type { Note } from "@/types/note"

interface NoteStoreValue {
  notes: Note[]
  addNote: (note: Note) => Promise<Note>
  updateNote: (id: string, patch: Partial<Note>) => Promise<Note>
  removeNote: (id: string) => Promise<void>
}

const NoteStoreContext = createContext<NoteStoreValue | null>(null)

export function NoteStoreProvider({ children }: { children: ReactNode }) {
  const [notes, setNotes] = useState<Note[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    notesApi
      .list()
      .then((data) => {
        setNotes(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load notes")
        setStatus("error")
      })
  }, [])

  const addNote = useCallback(async (note: Note) => {
    const created = await notesApi.create(note)
    setNotes((prev) => [created, ...prev])
    return created
  }, [])

  const updateNote = useCallback(async (id: string, patch: Partial<Note>) => {
    const updated = await notesApi.update(id, patch)
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
    return updated
  }, [])

  const removeNote = useCallback(async (id: string) => {
    await notesApi.remove(id)
    setNotes((prev) => prev.filter((n) => n.id !== id))
  }, [])

  const value = useMemo(
    () => ({ notes, addNote, updateNote, removeNote }),
    [notes, addNote, updateNote, removeNote]
  )

  if (status === "loading") return <LoadingScreen label="Loading notes…" />
  if (status === "error") return <ErrorScreen message={error ?? "Unknown error"} />

  return <NoteStoreContext.Provider value={value}>{children}</NoteStoreContext.Provider>
}

export function useNoteStore() {
  const ctx = useContext(NoteStoreContext)
  if (!ctx) throw new Error("useNoteStore must be used within a NoteStoreProvider")
  return ctx
}
