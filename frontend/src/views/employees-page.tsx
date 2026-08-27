"use client"

import { type FormEvent, useState } from "react"
import { Mail, Pencil, Phone, Plus, Trash2, Users } from "lucide-react"

import { PendingApprovals } from "@/components/employees/pending-approvals"
import { TeamAccounts } from "@/components/employees/team-accounts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { useEmployeeStore } from "@/lib/employee-store"
import { useSettingsStore } from "@/lib/settings-store"
import { formatDate } from "@/lib/format"
import type { Employee } from "@/types/employee"

interface FormState {
  name: string
  role: string
  email: string
  phone: string
  status: Employee["status"]
  dateJoined: string
  notes: string
}

function emptyForm(defaultRole: string): FormState {
  return { name: "", role: defaultRole, email: "", phone: "", status: "Active", dateJoined: "", notes: "" }
}

function formFromEmployee(e: Employee): FormState {
  return {
    name: e.name,
    role: e.role,
    email: e.email ?? "",
    phone: e.phone ?? "",
    status: e.status,
    dateJoined: e.dateJoined ?? "",
    notes: e.notes ?? "",
  }
}

export function EmployeesPage() {
  const { employees, addEmployee, updateEmployee, removeEmployee } = useEmployeeStore()
  const { settings } = useSettingsStore()
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const defaultRole = settings.employeeRoles[0] ?? "Technician"
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(() => emptyForm(defaultRole))
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const openAdd = () => {
    setEditingId(null)
    setForm(emptyForm(defaultRole))
    setFormError(null)
    setSheetOpen(true)
  }

  const openEdit = (employee: Employee) => {
    setEditingId(employee.id)
    setForm(formFromEmployee(employee))
    setFormError(null)
    setSheetOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) {
      setFormError("Name is required.")
      return
    }

    const payload = {
      name,
      role: form.role,
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      status: form.status,
      dateJoined: form.dateJoined || undefined,
      notes: form.notes.trim() || undefined,
    }

    setSubmitting(true)
    try {
      if (editingId) {
        await updateEmployee(editingId, payload)
        notify(`${name} updated.`)
      } else {
        await addEmployee({ id: crypto.randomUUID(), ...payload })
        notify(`${name} added.`)
      }
      setSheetOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save employee.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (employee: Employee) => {
    if (!window.confirm(`Remove "${employee.name}"? This can't be undone.`)) return
    try {
      await removeEmployee(employee.id)
      notify(`${employee.name} removed.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to remove employee.", "info")
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Employees</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {employees.length} employee{employees.length === 1 ? "" : "s"} on record.
            </p>
          </div>
          <Button onClick={openAdd}>
            <Plus className="size-4" /> Add Employee
          </Button>
        </div>

        <PendingApprovals onNotify={(message) => notify(message)} />
        <TeamAccounts onNotify={(message) => notify(message)} />

        {employees.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-surface-200 bg-card p-12 text-center shadow-soft">
            <Users className="size-8 text-surface-300" />
            <p className="text-sm font-medium text-surface-600">No employees yet.</p>
            <p className="text-xs text-muted-foreground">Add your team to keep a roster and contact details here.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-surface-200 bg-card shadow-soft">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-20 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell className="font-medium text-surface-900">{employee.name}</TableCell>
                    <TableCell>
                      <Badge variant="default">{employee.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5 text-xs text-surface-500">
                        {employee.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="size-3" /> {employee.email}
                          </span>
                        )}
                        {employee.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="size-3" /> {employee.phone}
                          </span>
                        )}
                        {!employee.email && !employee.phone && "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-surface-500">{formatDate(employee.dateJoined)}</TableCell>
                    <TableCell>
                      <Badge variant={employee.status === "Active" ? "success" : "default"}>{employee.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" title="Edit" onClick={() => openEdit(employee)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" title="Remove" onClick={() => handleDelete(employee)}>
                          <Trash2 className="size-4 text-danger-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>{editingId ? "Edit Employee" : "Add Employee"}</SheetTitle>
              <SheetDescription>
                {editingId ? "Update this employee's details." : "Add a new employee to the roster."}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="employeeName">Name *</Label>
                <Input
                  id="employeeName"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Priya Shah"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="employeeRole">Role</Label>
                <Select value={form.role} onValueChange={(v) => set("role", v)}>
                  <SelectTrigger id="employeeRole" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {settings.employeeRoles.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="employeeEmail">Email</Label>
                <Input
                  id="employeeEmail"
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="employeePhone">Phone</Label>
                <Input
                  id="employeePhone"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="employeeDateJoined">Date Joined</Label>
                <Input
                  id="employeeDateJoined"
                  type="date"
                  value={form.dateJoined}
                  onChange={(e) => set("dateJoined", e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="employeeStatus">Status</Label>
                <Select value={form.status} onValueChange={(v) => set("status", v as Employee["status"])}>
                  <SelectTrigger id="employeeStatus" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="employeeNotes">Notes</Label>
                <Textarea
                  id="employeeNotes"
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder="Optional"
                />
              </div>
              {formError && <p className="text-sm text-danger-600">{formError}</p>}
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving…" : editingId ? "Save Changes" : "Add Employee"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}