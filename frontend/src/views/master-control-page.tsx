"use client"

import { type FormEvent, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { KeyRound, LogIn, Lock, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Toast, type ToastState } from "@/components/ui/toast"
import { masterApi } from "@/lib/api"
import { setAuthToken, setCachedUser } from "@/lib/auth-token"
import { formatDate } from "@/lib/format"
import type { AuthUser, UserRole } from "@/types/auth"

// This page is not linked from anywhere in the app — no nav item, no settings reference,
// nothing that would surface it to someone browsing normally, even from a fully logged-in
// admin session. It authenticates itself independently of the normal login system (a shared
// master key, not a user account), by design — recovery access that still works even if every
// real account is locked out, deleted, or demoted by mistake. The key is kept in
// sessionStorage only (cleared when the tab closes), never persisted longer than that.
const KEY_STORAGE = "techbranch:master-key-session"

interface CreateForm {
  fullName: string
  email: string
  password: string
  role: UserRole
}

const EMPTY_CREATE_FORM: CreateForm = { fullName: "", email: "", password: "", role: "employee" }

export function MasterControlPage() {
  const router = useRouter()
  const [key, setKey] = useState("")
  const [keyInput, setKeyInput] = useState("")
  const [unlocking, setUnlocking] = useState(false)
  const [unlockError, setUnlockError] = useState<string | null>(null)

  const [users, setUsers] = useState<AuthUser[]>([])
  const [maintenance, setMaintenance] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState<CreateForm>(EMPTY_CREATE_FORM)
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  useEffect(() => {
    const stored = sessionStorage.getItem(KEY_STORAGE)
    if (stored) {
      setKey(stored)
      setKeyInput(stored)
    }
  }, [])

  const refresh = async (k: string) => {
    const [freshUsers, freshMaintenance] = await Promise.all([
      masterApi.listUsers(k),
      masterApi.getMaintenance(k),
    ])
    setUsers(freshUsers)
    setMaintenance(freshMaintenance.enabled)
  }

  useEffect(() => {
    if (!key) return
    refresh(key).catch(() => {
      // A previously-valid stored key that's since been rotated — drop it and fall back
      // to the unlock screen instead of sitting on a broken page.
      sessionStorage.removeItem(KEY_STORAGE)
      setKey("")
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault()
    setUnlockError(null)
    setUnlocking(true)
    try {
      await masterApi.listUsers(keyInput)
      sessionStorage.setItem(KEY_STORAGE, keyInput)
      setKey(keyInput)
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : "Failed to unlock.")
    } finally {
      setUnlocking(false)
    }
  }

  const toggleMaintenance = async () => {
    try {
      const result = await masterApi.setMaintenance(key, !maintenance)
      setMaintenance(result.enabled)
      notify(`Maintenance mode ${result.enabled ? "enabled" : "disabled"}.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to change maintenance mode.", "info")
    }
  }

  const changeRole = async (user: AuthUser, role: UserRole) => {
    if (role === user.role) return
    setBusyId(user.id)
    try {
      const updated = await masterApi.updateRole(key, user.id, role)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      notify(`${user.fullName} is now ${role}.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to change role.", "info")
    } finally {
      setBusyId(null)
    }
  }

  const resetPassword = async (user: AuthUser) => {
    const next = window.prompt(`New password for ${user.fullName} (min 8 characters):`)
    if (!next) return
    if (next.length < 8) {
      notify("Password must be at least 8 characters.", "info")
      return
    }
    setBusyId(user.id)
    try {
      await masterApi.resetPassword(key, user.id, next)
      notify(`${user.fullName}'s password has been reset.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to reset password.", "info")
    } finally {
      setBusyId(null)
    }
  }

  const enterAs = async (user: AuthUser) => {
    setBusyId(user.id)
    try {
      const { token, user: freshUser } = await masterApi.impersonate(key, user.id)
      // Same shape a normal login leaves behind — from here on the rest of the app can't
      // tell the difference. sessionStorage (not "remembered") so this doesn't linger past
      // the tab closing, matching how getting in here in the first place works.
      setAuthToken(token, false)
      setCachedUser(freshUser, false)
      router.push("/")
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to enter as this account.", "info")
      setBusyId(null)
    }
  }

  const deleteUser = async (user: AuthUser) => {
    if (!window.confirm(`Permanently delete "${user.fullName}" (${user.email})? This can't be undone.`)) return
    setBusyId(user.id)
    try {
      await masterApi.deleteUser(key, user.id)
      setUsers((prev) => prev.filter((u) => u.id !== user.id))
      notify(`${user.fullName} deleted.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete user.", "info")
    } finally {
      setBusyId(null)
    }
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const created = await masterApi.createUser(key, createForm)
      setUsers((prev) => [created, ...prev])
      setCreateForm(EMPTY_CREATE_FORM)
      notify(`${created.fullName} created.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to create user.", "info")
    } finally {
      setCreating(false)
    }
  }

  if (!key) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-900 px-6">
        <form onSubmit={handleUnlock} className="w-full max-w-sm rounded-2xl bg-surface-800 p-8 shadow-elevated">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-surface-700">
              <Lock className="size-6 text-surface-300" />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-surface-100">Master Key</h1>
          </div>
          <Input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Enter master key"
            className="mt-6 h-11 border-surface-600 bg-surface-900 text-surface-100"
            autoFocus
          />
          {unlockError && <p className="mt-2 text-sm text-danger-500">{unlockError}</p>}
          <Button type="submit" className="mt-4 h-11 w-full" disabled={unlocking}>
            {unlocking ? "Unlocking…" : "Unlock"}
          </Button>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-surface-50 px-6 py-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex items-center gap-2">
          <KeyRound className="size-5 text-surface-500" />
          <h1 className="text-xl font-semibold text-surface-900">Master Control</h1>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
          <div>
            <div className="text-sm font-semibold text-surface-900">Maintenance Mode</div>
            <div className="text-xs text-muted-foreground">
              {maintenance ? "Site is currently down for all visitors." : "Site is live."}
            </div>
          </div>
          <Button variant={maintenance ? "destructive" : "secondary"} onClick={toggleMaintenance}>
            {maintenance ? "Disable" : "Enable"}
          </Button>
        </div>

        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-xl border border-surface-200 bg-card p-4 shadow-soft sm:grid-cols-5"
        >
          <div className="flex flex-col gap-1 sm:col-span-1">
            <Label htmlFor="mc-name">Full Name</Label>
            <Input
              id="mc-name"
              value={createForm.fullName}
              onChange={(e) => setCreateForm((p) => ({ ...p, fullName: e.target.value }))}
              required
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-1">
            <Label htmlFor="mc-email">Email</Label>
            <Input
              id="mc-email"
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-1">
            <Label htmlFor="mc-password">Password</Label>
            <Input
              id="mc-password"
              type="password"
              value={createForm.password}
              onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
              required
            />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-1">
            <Label>Role</Label>
            <Select
              value={createForm.role}
              onValueChange={(v) => setCreateForm((p) => ({ ...p, role: v as UserRole }))}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="employee">employee</SelectItem>
                <SelectItem value="admin">admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end sm:col-span-1">
            <Button type="submit" className="w-full" disabled={creating}>
              {creating ? "Creating…" : "Create Account"}
            </Button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-surface-200 bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Access</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium text-surface-900">{u.fullName}</TableCell>
                  <TableCell className="text-surface-600">{u.email}</TableCell>
                  <TableCell>
                    <Select value={u.role} onValueChange={(v) => changeRole(u, v as UserRole)} disabled={busyId === u.id}>
                      <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">admin</SelectItem>
                        <SelectItem value="employee">employee</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.status === "active" ? "success" : "warning"}>{u.status}</Badge>
                  </TableCell>
                  <TableCell className="text-surface-500">{formatDate(u.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button size="sm" disabled={busyId === u.id} onClick={() => enterAs(u)} title="Enter as this account">
                        <LogIn className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === u.id}
                        onClick={() => resetPassword(u)}
                        title="Reset Password"
                      >
                        <KeyRound className="size-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busyId === u.id}
                        onClick={() => deleteUser(u)}
                        title="Delete"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
