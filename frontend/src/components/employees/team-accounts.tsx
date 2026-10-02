"use client"

import { useEffect, useState } from "react"
import { ShieldCheck } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { authApi } from "@/lib/api"
import { useAuth } from "@/lib/auth-store"
import { formatDate } from "@/lib/format"
import type { AuthUser, UserRole } from "@/types/auth"

// This is the *real* access-control role (admin vs employee — what dashboard you land on,
// what pages/actions are gated) — a completely separate thing from the Employees table's
// "Role" column above, which is just a free-text job-title label with no bearing on login
// access. Previously there was no way to change this after signup at all (only the very
// first account ever created bootstraps as admin; every account after that is stuck as
// employee forever) short of editing the database directly.
export function TeamAccounts({ onNotify }: { onNotify: (message: string) => void }) {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<AuthUser[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    authApi
      .listUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
      .finally(() => setLoading(false))
  }, [])

  const changeRole = async (target: AuthUser, role: UserRole) => {
    if (role === target.role) return
    setBusyId(target.id)
    try {
      const updated = await authApi.updateUserRole(target.id, role)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      onNotify(`${target.fullName} is now ${role === "admin" ? "an admin" : "a staff member"}.`)
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to change role.")
    } finally {
      setBusyId(null)
    }
  }

  const resetPassword = async (target: AuthUser) => {
    // Passwords are one-way hashed — there's no way to look one up, for the account
    // holder or an admin. This is the only recovery path until there's a self-serve
    // Forgot Password flow (blocked on email sending being set up).
    const next = window.prompt(`New password for ${target.fullName} (min 8 characters):`)
    if (!next) return
    if (next.length < 8) {
      onNotify("Password must be at least 8 characters.")
      return
    }
    setBusyId(target.id)
    try {
      await authApi.resetPassword(target.id, next)
      onNotify(`${target.fullName}'s password has been reset — let them know the new one.`)
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to reset password.")
    } finally {
      setBusyId(null)
    }
  }

  if (loading || users.length === 0) return null

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-surface-200 bg-card p-4 shadow-soft">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-4 text-surface-500" />
        <h2 className="text-sm font-semibold text-surface-900">Team Accounts &amp; Access</h2>
      </div>
      <p className="text-xs text-muted-foreground">
        Controls what a login can actually see and do — separate from the job-title
        &quot;Role&quot; shown in the table below.
      </p>
      <div className="overflow-hidden rounded-lg border border-surface-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Access</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Password</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const isSelf = u.id === currentUser?.id
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-medium text-surface-900">
                    {u.fullName}
                    {isSelf && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}
                  </TableCell>
                  <TableCell className="text-surface-600">{u.email}</TableCell>
                  <TableCell>
                    {isSelf ? (
                      <Badge variant="default">{u.role}</Badge>
                    ) : (
                      <Select
                        value={u.role}
                        onValueChange={(v) => changeRole(u, v as UserRole)}
                        disabled={busyId === u.id}
                      >
                        <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">admin</SelectItem>
                          <SelectItem value="employee">employee</SelectItem>
                          <SelectItem value="wholesaler">wholesaler</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.status === "active" ? "success" : "warning"}>{u.status}</Badge>
                  </TableCell>
                  <TableCell className="text-surface-500">{formatDate(u.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === u.id}
                      onClick={() => resetPassword(u)}
                    >
                      Reset Password
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
