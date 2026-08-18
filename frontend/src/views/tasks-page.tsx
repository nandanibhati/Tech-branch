"use client"

import { type FormEvent, useMemo, useState } from "react"
import Link from "next/link"
import { CheckSquare, ClipboardList, Plus, Trash2, UserRound } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { formatDate } from "@/lib/format"
import { useAuth } from "@/lib/auth-store"
import { useEmployeeStore } from "@/lib/employee-store"
import { useTaskStore } from "@/lib/task-store"
import { cn } from "@/lib/utils"
import type { Task, TaskStatus } from "@/types/task"

const STATUS_TONE: Record<TaskStatus, "default" | "warning" | "success"> = {
  Pending: "default",
  "In Progress": "warning",
  Done: "success",
}

interface FormState {
  title: string
  description: string
  assignedToId: string
  dueDate: string
}

const emptyForm = (defaultAssigneeId: string): FormState => ({
  title: "",
  description: "",
  assignedToId: defaultAssigneeId,
  dueDate: "",
})

function TaskCard({
  task,
  showAssignee,
  canManage,
  onStatusChange,
  onDelete,
}: {
  task: Task
  showAssignee: boolean
  canManage: boolean
  onStatusChange: (task: Task, status: TaskStatus) => void
  onDelete: (task: Task) => void
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-surface-900">{task.title}</h3>
          {task.description && (
            <p className="mt-1 line-clamp-3 text-sm whitespace-pre-wrap text-surface-500">{task.description}</p>
          )}
        </div>
        {canManage && (
          <Button variant="ghost" size="icon" title="Delete" onClick={() => onDelete(task)} className="shrink-0">
            <Trash2 className="size-4 text-danger-600" />
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-surface-500">
        {showAssignee && (
          <span className="flex items-center gap-1">
            <UserRound className="size-3.5" /> {task.assignedToName}
          </span>
        )}
        <span>
          Assigned by <span className="font-medium text-surface-700">{task.assignedByName}</span>
          {task.createdAt ? ` on ${formatDate(task.createdAt)}` : ""}
        </span>
        {task.dueDate && <span>Due {formatDate(task.dueDate)}</span>}
      </div>

      <div className="mt-1">
        <Select value={task.status} onValueChange={(v) => onStatusChange(task, v as TaskStatus)}>
          <SelectTrigger size="sm" className="h-7 w-fit gap-1.5 rounded-full border-none px-2.5 text-[11px] font-semibold shadow-none">
            <Badge variant={STATUS_TONE[task.status]} className="border-0 bg-transparent p-0 shadow-none">
              {task.status}
            </Badge>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="In Progress">In Progress</SelectItem>
            <SelectItem value="Done">Done</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

export function TasksPage() {
  const { user } = useAuth()
  const { tasks, addTask, updateTask, removeTask } = useTaskStore()
  const { employees } = useEmployeeStore()
  const isAdmin = user?.role === "admin"
  const activeEmployees = useMemo(() => employees.filter((e) => e.status === "Active"), [employees])

  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  // Employees: which of their two tabs is active. Admins: which employee tile is focused
  // (null = an overview of everyone, unfiltered).
  const [employeeTab, setEmployeeTab] = useState<"assignedToMe" | "assignedByMe">("assignedToMe")
  const [focusedEmployeeName, setFocusedEmployeeName] = useState<string | null>(null)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm(activeEmployees[0]?.id ?? ""))
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const openAdd = () => {
    setForm(emptyForm(activeEmployees[0]?.id ?? ""))
    setFormError(null)
    setSheetOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const title = form.title.trim()
    const assignee = activeEmployees.find((emp) => emp.id === form.assignedToId)
    if (!title || !assignee) {
      setFormError("Title and assignee are required.")
      return
    }

    setSubmitting(true)
    try {
      await addTask({
        id: crypto.randomUUID(),
        title,
        description: form.description.trim() || undefined,
        assignedToId: assignee.id,
        assignedToName: assignee.name,
        assignedByName: user?.fullName ?? "Someone",
        dueDate: form.dueDate || undefined,
        status: "Pending",
      })
      notify(`Task assigned to ${assignee.name}.`)
      setSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create task.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    try {
      await updateTask(task.id, { status })
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update task.", "info")
    }
  }

  const handleDelete = async (task: Task) => {
    if (!window.confirm(`Delete "${task.title}"? This can't be undone.`)) return
    try {
      await removeTask(task.id)
      notify(`${task.title} deleted.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete task.", "info")
    }
  }

  // Per-employee counts for the admin tile grid.
  const tileCounts = useMemo(() => {
    const counts = new Map<string, { total: number; pending: number }>()
    for (const t of tasks) {
      const entry = counts.get(t.assignedToName) ?? { total: 0, pending: 0 }
      entry.total += 1
      if (t.status !== "Done") entry.pending += 1
      counts.set(t.assignedToName, entry)
    }
    return counts
  }, [tasks])

  const visibleTasks = useMemo(() => {
    if (isAdmin) {
      return focusedEmployeeName ? tasks.filter((t) => t.assignedToName === focusedEmployeeName) : tasks
    }
    return employeeTab === "assignedToMe"
      ? tasks.filter((t) => t.assignedToName === user?.fullName)
      : tasks.filter((t) => t.assignedByName === user?.fullName)
  }, [isAdmin, tasks, focusedEmployeeName, employeeTab, user?.fullName])

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Tasks</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {isAdmin
                ? "See what everyone's working on, or assign something new."
                : "Tasks assigned to you, and tasks you've assigned to others."}
            </p>
          </div>
          <Button
            onClick={openAdd}
            disabled={activeEmployees.length === 0}
            title={activeEmployees.length === 0 ? "Add an employee first — there's nobody to assign a task to yet" : undefined}
          >
            <Plus className="size-4" /> New Task
          </Button>
        </div>

        {activeEmployees.length === 0 && (
          <div className="rounded-xl border border-warning-500/20 bg-warning-50 px-4 py-3 text-sm text-warning-700">
            {isAdmin ? (
              <>
                You don&apos;t have any employees added yet, so there&apos;s nobody to assign a task to.{" "}
                <Link href="/employees" className="font-medium underline underline-offset-2">
                  Add an employee
                </Link>{" "}
                to get started.
              </>
            ) : (
              "There are no employees set up yet — ask an admin to add the team before tasks can be assigned."
            )}
          </div>
        )}

        {isAdmin ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setFocusedEmployeeName(null)}
              className={cn(
                "flex flex-col items-start gap-1 rounded-xl border p-4 text-left shadow-soft transition-colors",
                focusedEmployeeName === null
                  ? "border-brand-500 bg-brand-50"
                  : "border-surface-200 bg-card hover:bg-surface-50"
              )}
            >
              <ClipboardList className="size-5 text-brand-600" />
              <span className="text-lg font-semibold text-surface-900">{tasks.length}</span>
              <span className="text-xs font-medium text-surface-500">Everyone</span>
            </button>
            {activeEmployees.map((emp) => {
              const counts = tileCounts.get(emp.name) ?? { total: 0, pending: 0 }
              const focused = focusedEmployeeName === emp.name
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => setFocusedEmployeeName(emp.name)}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-xl border p-4 text-left shadow-soft transition-colors",
                    focused ? "border-brand-500 bg-brand-50" : "border-surface-200 bg-card hover:bg-surface-50"
                  )}
                >
                  <UserRound className="size-5 text-brand-600" />
                  <span className="text-lg font-semibold text-surface-900">{counts.total}</span>
                  <span className="truncate text-xs font-medium text-surface-500">
                    {emp.name} {counts.pending > 0 ? `· ${counts.pending} open` : ""}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="flex items-center gap-1 rounded-lg bg-surface-100 p-1 text-xs font-medium w-fit">
            {(
              [
                ["assignedToMe", "Assigned to Me"],
                ["assignedByMe", "Assigned by Me"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setEmployeeTab(key)}
                className={cn(
                  "rounded-md px-3 py-1.5 transition-colors",
                  employeeTab === key ? "bg-card text-surface-800 shadow-sm" : "text-surface-500 hover:text-surface-700"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {visibleTasks.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-surface-200 bg-card p-12 text-center shadow-soft">
            <CheckSquare className="size-8 text-surface-300" />
            <p className="text-sm font-medium text-surface-600">Nothing here.</p>
            <p className="text-xs text-muted-foreground">
              {isAdmin ? "No tasks for this selection yet." : "You're all caught up."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                showAssignee={isAdmin && focusedEmployeeName === null}
                canManage={isAdmin || t.assignedByName === user?.fullName}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>New Task</SheetTitle>
              <SheetDescription>Assign something to a teammate.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="taskTitle">Title *</Label>
                <Input
                  id="taskTitle"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="e.g. Restock LCD screens"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="taskAssignee">Assign To *</Label>
                <Select value={form.assignedToId} onValueChange={(v) => set("assignedToId", v)}>
                  <SelectTrigger id="taskAssignee" className="w-full"><SelectValue placeholder="Select a person" /></SelectTrigger>
                  <SelectContent>
                    {activeEmployees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="taskDueDate">Due Date</Label>
                <Input
                  id="taskDueDate"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => set("dueDate", e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="taskDescription">Description</Label>
                <Textarea
                  id="taskDescription"
                  rows={5}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Any extra detail…"
                />
              </div>
              {formError && <p className="text-sm text-danger-600">{formError}</p>}
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Assigning…" : "Assign Task"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
