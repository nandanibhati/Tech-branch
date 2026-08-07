import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { ErrorScreen, LoadingScreen } from "@/components/layout/status-screen"
import { templatesApi } from "@/lib/api"
import type { Template } from "@/types/template"

interface TemplateStoreValue {
  templates: Template[]
  addTemplate: (template: Template) => Promise<Template>
  updateTemplate: (id: string, patch: Partial<Template>) => Promise<Template>
  removeTemplate: (id: string) => Promise<void>
}

const TemplateStoreContext = createContext<TemplateStoreValue | null>(null)

export function TemplateStoreProvider({ children }: { children: ReactNode }) {
  const [templates, setTemplates] = useState<Template[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    templatesApi
      .list()
      .then((data) => {
        setTemplates(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load templates")
        setStatus("error")
      })
  }, [])

  const addTemplate = useCallback(async (template: Template) => {
    const created = await templatesApi.create(template)
    setTemplates((prev) => [created, ...prev])
    return created
  }, [])

  const updateTemplate = useCallback(async (id: string, patch: Partial<Template>) => {
    const updated = await templatesApi.update(id, patch)
    setTemplates((prev) => prev.map((t) => (t.id === id ? updated : t)))
    return updated
  }, [])

  const removeTemplate = useCallback(async (id: string) => {
    await templatesApi.remove(id)
    setTemplates((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const value = useMemo(
    () => ({ templates, addTemplate, updateTemplate, removeTemplate }),
    [templates, addTemplate, updateTemplate, removeTemplate]
  )

  if (status === "loading") return <LoadingScreen label="Loading templates…" />
  if (status === "error") return <ErrorScreen message={error ?? "Unknown error"} />

  return <TemplateStoreContext.Provider value={value}>{children}</TemplateStoreContext.Provider>
}

export function useTemplateStore() {
  const ctx = useContext(TemplateStoreContext)
  if (!ctx) throw new Error("useTemplateStore must be used within a TemplateStoreProvider")
  return ctx
}
