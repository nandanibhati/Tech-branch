"use client"

import { type FormEvent, useMemo, useState } from "react"
import Link from "next/link"
import { CalendarDays, CheckSquare, ChevronDown, ClipboardList, Pencil, Plus, Trash2, UserRound } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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
import { useSettingsStore } from "@/lib/settings-store"
import { type Task, type TaskCategory, type TaskPriority, type TaskStatus } from "@/types/task"

const STATUS_TONE: Record<TaskStatus, "default" | "warning" | "success"> = {
  Pending: "default",
  "In Progress": "warning",
  Done: "success",
}

const PRIORITY_DOT: Record<TaskPriority, string> = {
  Low: "bg-surface-400",
  Medium: "bg-warning-500",
  High: "bg-danger-500",
}

const PRIORITY_PILL: Record<TaskPriority, string> = {
  Low: "bg-surface-100 text-surface-600",
  Medium: "bg-warning-50 text-warning-700",
  High: "bg-danger-50 text-danger-700",
}

interface FormState {
  title: string
  description: string
  assignedToId: string
  priority: TaskPriority
  category: TaskCategory
  dueDate: string
}

const emptyForm = (defaultAssigneeId: string): FormState => ({
  title: "",
  description: "",
  assignedToId: defaultAssigneeId,
  priority: "Medium",
  category: "General",
  dueDate: "",
})

const formFromTask = (task: Task): FormState => ({
  title: task.title,
  description: task.description ?? "",
  assignedToId: task.assignedToId,
  priority: task.priority,
  category: task.category,
  dueDate: task.dueDate ?? "",
})

function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm",
        PRIORITY_PILL[priority]
      )}
    >
      <span className={cn("size-1.5 rounded-full", PRIORITY_DOT[priority])} />
      {priority}
    </span>
  )
}

function NoteCell({
  task,
  canRespond,
  onSave,
}: {
  task: Task
  canRespond: boolean
  onSave: (note: string) => void
}) {
  const [draft, setDraft] = useState(task.responseNote ?? "")

  if (!canRespond) {
    return task.responseNote ? (
      <span className="line-clamp-2 max-w-[160px] text-xs text-surface-500">{task.responseNote}</span>
    ) : (
      <span className="text-xs text-surface-300">—</span>
    )
  }

  return (
    <Popover onOpenChange={(open) => open && setDraft(task.responseNote ?? "")}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
          {task.responseNote ? (
            <span className="line-clamp-1 max-w-[140px]">{task.responseNote}</span>
          ) : (
            <span className="text-surface-400">Add note</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72" onClick={(e) => e.stopPropagation()}>
        <Label className="text-[11px] font-medium tracking-wide text-surface-400 uppercase">
          Note back to {task.assignedByName}
        </Label>
        <Textarea
          className="mt-1.5"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          placeholder="e.g. Done, but needed a replacement screen"
        />
        <Button size="sm" className="mt-2 w-full" onClick={() => onSave(draft)}>
          Save Note
        </Button>
      </PopoverContent>
    </Popover>
  )
}

export function TasksPage() {
  const { user } = useAuth()
  const { tasks, addTask, updateTask, removeTask } = useTaskStore()
  const { employees } = useEmployeeStore()
  const { settings } = useSettingsStore()
  const isAdmin = user?.role === "admin"
  const activeEmployees = useMemo(() => employees.filter((e) => e.status === "Active"), [employees])

  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  // Employees: which of their two tabs is active. Admins: which employee tile is focused
  // (null = an overview of everyone, unfiltered).
  const [employeeTab, setEmployeeTab] = useState<"assignedToMe" | "assignedByMe">("assignedToMe")
  const [focusedEmployeeName, setFocusedEmployeeName] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | "all">("all")
  const [completedOpen, setCompletedOpen] = useState(false)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm(activeEmployees[0]?.id ?? ""))
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const openAdd = () => {
    setEditingTaskId(null)
    setForm(emptyForm(activeEmployees[0]?.id ?? ""))
    setFormError(null)
    setSheetOpen(true)
  }

  const openEdit = (task: Task) => {
    setEditingTaskId(task.id)
    setForm(formFromTask(task))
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
      if (editingTaskId) {
        await updateTask(editingTaskId, {
          title,
          description: form.description.trim() || undefined,
          assignedToId: assignee.id,
          assignedToName: assignee.name,
          dueDate: form.dueDate || undefined,
          priority: form.priority,
          category: form.category,
        })
        notify(`${title} updated.`)
      } else {
        await addTask({
          id: crypto.randomUUID(),
          title,
          description: form.description.trim() || undefined,
          assignedToId: assignee.id,
          assignedToName: assignee.name,
          assignedByName: user?.fullName ?? "Someone",
          dueDate: form.dueDate || undefined,
          status: "Pending",
          priority: form.priority,
          category: form.category,
        })
        notify(`Task assigned to ${assignee.name}.`)
      }
      setSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save task.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    try {
      await updateTask(task.id, { status })
      if (status === "Done") {
        // The task is about to vanish from the main list into the Completed section —
        // confirm where it went instead of it just silently disappearing, and open the
        // section so it's immediately visible.
        notify(`"${task.title}" marked done — moved to Completed.`)
        setCompletedOpen(true)
      } else if (task.status === "Done") {
        notify(`"${task.title}" reopened.`)
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update task.", "info")
    }
  }

  const handleSaveNote = async (task: Task, note: string) => {
    try {
      await updateTask(task.id, { responseNote: note.trim() || undefined })
      notify("Note saved.")
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save note.", "info")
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

  const scopedTasks = useMemo(() => {
    const base = isAdmin
      ? focusedEmployeeName
        ? tasks.filter((t) => t.assignedToName === focusedEmployeeName)
        : tasks
      : employeeTab === "assignedToMe"
        ? tasks.filter((t) => t.assignedToName === user?.fullName)
        : tasks.filter((t) => t.assignedByName === user?.fullName)
    return categoryFilter === "all" ? base : base.filter((t) => t.category === categoryFilter)
  }, [isAdmin, tasks, focusedEmployeeName, employeeTab, user?.fullName, categoryFilter])

  // Completed tasks move out of the main list into a collapsed "Completed" section below,
  // so they don't clutter the working view once they're done.
  const visibleTasks = useMemo(() => scopedTasks.filter((t) => t.status !== "Done"), [scopedTasks])
  const completedTasks = useMemo(() => scopedTasks.filter((t) => t.status === "Done"), [scopedTasks])

  const showAssigneeColumn = isAdmin && focusedEmployeeName === null

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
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
              <span className="text-lg font-semibold text-surface-900">
                {tasks.filter((t) => t.status !== "Done").length}
              </span>
              <span className="text-xs font-medium text-surface-500">Everyone · {tasks.length} total</span>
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
                  {/* Open task count is the number that matters day-to-day, so it's the big
                      one — total is secondary context, not the headline. */}
                  <span className="text-lg font-semibold text-surface-900">{counts.pending}</span>
                  <span className="truncate text-xs font-medium text-surface-500">
                    {emp.name} · {counts.total} total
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

        <div className="flex items-center gap-2">
          <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as TaskCategory | "all")}>
            <SelectTrigger size="sm" className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {settings.taskCategories.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {visibleTasks.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-surface-200 bg-card p-12 text-center shadow-soft">
            <CheckSquare className="size-8 text-surface-300" />
            <p className="text-sm font-medium text-surface-600">Nothing here.</p>
            <p className="text-xs text-muted-foreground">
              {isAdmin ? "No tasks for this selection yet." : "You're all caught up."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col overflow-hidden rounded-xl border border-surface-200 bg-card shadow-soft">
            <div className="thin-scrollbar overflow-auto">
              <Table className="min-w-[1050px] table-auto">
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    {showAssigneeColumn && <TableHead>Assigned To</TableHead>}
                    <TableHead>Assigned By</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleTasks.map((task) => {
                    const canManage = isAdmin || task.assignedByName === user?.fullName
                    const canRespond = task.assignedToName === user?.fullName
                    return (
                      <TableRow key={task.id}>
                        <TableCell className="max-w-xs py-3.5 whitespace-normal">
                          <div className="font-medium text-surface-900">{task.title}</div>
                          {task.description && (
                            <div className="mt-0.5 line-clamp-2 text-xs text-surface-500">{task.description}</div>
                          )}
                        </TableCell>
                        {showAssigneeColumn && (
                          <TableCell className="py-3.5">
                            <span className="flex items-center gap-2 text-surface-700">
                              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-surface-100">
                                <UserRound className="size-3.5 text-surface-400" />
                              </span>
                              {task.assignedToName}
                            </span>
                          </TableCell>
                        )}
                        <TableCell className="py-3.5">
                          <span className="flex items-center gap-2 text-surface-700">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-50">
                              <UserRound className="size-3.5 text-brand-500" />
                            </span>
                            {task.assignedByName}
                          </span>
                          {task.createdAt && (
                            <div className="mt-0.5 ml-8 text-xs text-surface-400">{formatDate(task.createdAt)}</div>
                          )}
                        </TableCell>
                        <TableCell className="py-3.5">
                          <Badge variant="outline">{task.category}</Badge>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <PriorityBadge priority={task.priority} />
                        </TableCell>
                        <TableCell className="py-3.5">
                          <Select value={task.status} onValueChange={(v) => handleStatusChange(task, v as TaskStatus)}>
                            <SelectTrigger size="sm" className="h-8 w-fit border-none p-0 shadow-none">
                              <Badge variant={STATUS_TONE[task.status]} className="rounded-full px-3 py-1.5 text-[11px] font-semibold shadow-sm">
                                {task.status}
                              </Badge>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Pending">Pending</SelectItem>
                              <SelectItem value="In Progress">In Progress</SelectItem>
                              <SelectItem value="Done">Done</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="py-3.5 text-surface-600">
                          <span className="flex items-center gap-1.5">
                            <CalendarDays className="size-3.5 text-surface-400" />
                            {task.dueDate ? formatDate(task.dueDate) : "No due date"}
                          </span>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <NoteCell task={task} canRespond={canRespond} onSave={(note) => handleSaveNote(task, note)} />
                        </TableCell>
                        <TableCell className="py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canManage && (
                              <Button variant="ghost" size="icon" title="Edit" onClick={() => openEdit(task)}>
                                <Pencil className="size-4" />
                              </Button>
                            )}
                            {canManage && (
                              <Button variant="ghost" size="icon" title="Delete" onClick={() => handleDelete(task)}>
                                <Trash2 className="size-4 text-danger-600" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {completedTasks.length > 0 && (
          <div className="rounded-xl border border-surface-200 bg-card shadow-soft">
            <button
              type="button"
              onClick={() => setCompletedOpen((o) => !o)}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
            >
              <span className="text-sm font-semibold text-surface-700">
                Completed ({completedTasks.length})
              </span>
              <ChevronDown className={cn("size-4 text-surface-400 transition-transform", completedOpen && "rotate-180")} />
            </button>
            {completedOpen && (
              <div className="thin-scrollbar overflow-auto border-t border-surface-200">
                <Table className="min-w-[900px] table-auto">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Task</TableHead>
                      {showAssigneeColumn && <TableHead>Assigned To</TableHead>}
                      <TableHead>Category</TableHead>
                      <TableHead>Note</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {completedTasks.map((task) => {
                      const canManage = isAdmin || task.assignedByName === user?.fullName
                      const canRespond = task.assignedToName === user?.fullName
                      return (
                        <TableRow key={task.id}>
                          <TableCell className="max-w-xs py-3 whitespace-normal text-surface-500">{task.title}</TableCell>
                          {showAssigneeColumn && <TableCell className="py-3 text-surface-500">{task.assignedToName}</TableCell>}
                          <TableCell className="py-3">
                            <Badge variant="outline">{task.category}</Badge>
                          </TableCell>
                          <TableCell className="py-3">
                            <NoteCell task={task} canRespond={canRespond} onSave={(note) => handleSaveNote(task, note)} />
                          </TableCell>
                          <TableCell className="py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => handleStatusChange(task, "Pending")}
                              >
                                Reopen
                              </Button>
                              {canManage && (
                                <Button variant="ghost" size="icon" title="Delete" onClick={() => handleDelete(task)}>
                                  <Trash2 className="size-4 text-danger-600" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>{editingTaskId ? "Edit Task" : "New Task"}</SheetTitle>
              <SheetDescription>
                {editingTaskId ? "Update this task's details." : "Assign something to a teammate."}
              </SheetDescription>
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
              <div className="grid grid-cols-2 gap-3">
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
                  <Label htmlFor="taskPriority">Priority</Label>
                  <Select value={form.priority} onValueChange={(v) => set("priority", v as TaskPriority)}>
                    <SelectTrigger id="taskPriority" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="taskCategory">Category</Label>
                  <Select value={form.category} onValueChange={(v) => set("category", v as TaskCategory)}>
                    <SelectTrigger id="taskCategory" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {settings.taskCategories.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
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
                {submitting ? "Saving…" : editingTaskId ? "Save Changes" : "Assign Task"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
