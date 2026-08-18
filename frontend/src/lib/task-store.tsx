import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { tasksApi } from "@/lib/api"
import type { Task } from "@/types/task"

interface TaskStoreValue {
  tasks: Task[]
  status: "loading" | "ready" | "error"
  error: string | null
  addTask: (task: Task) => Promise<Task>
  updateTask: (id: string, patch: Partial<Task>) => Promise<Task>
  removeTask: (id: string) => Promise<void>
}

const TaskStoreContext = createContext<TaskStoreValue | null>(null)

export function TaskStoreProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    tasksApi
      .list()
      .then((data) => {
        setTasks(data)
        setStatus("ready")
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load tasks")
        setStatus("error")
      })
  }, [])

  const addTask = useCallback(async (task: Task) => {
    const created = await tasksApi.create(task)
    setTasks((prev) => [created, ...prev])
    return created
  }, [])

  const updateTask = useCallback(async (id: string, patch: Partial<Task>) => {
    const updated = await tasksApi.update(id, patch)
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)))
    return updated
  }, [])

  const removeTask = useCallback(async (id: string) => {
    await tasksApi.remove(id)
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const value = useMemo(
    () => ({ tasks, status, error, addTask, updateTask, removeTask }),
    [tasks, status, error, addTask, updateTask, removeTask]
  )

  return <TaskStoreContext.Provider value={value}>{children}</TaskStoreContext.Provider>
}

export function useTaskStore() {
  const ctx = useContext(TaskStoreContext)
  if (!ctx) throw new Error("useTaskStore must be used within a TaskStoreProvider")
  return ctx
}
