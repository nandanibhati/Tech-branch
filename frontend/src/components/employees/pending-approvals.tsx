"use client"

import { useEffect, useState } from "react"
import { Check, UserCheck, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { authApi } from "@/lib/api"
import { formatDate } from "@/lib/format"
import type { AuthUser } from "@/types/auth"

export function PendingApprovals({ onNotify }: { onNotify: (message: string) => void }) {
  const [pending, setPending] = useState<AuthUser[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  const refresh = () => {
    authApi
      .listPending()
      .then(setPending)
      .catch(() => setPending([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    refresh()
  }, [])

  const approve = async (user: AuthUser) => {
    setBusyId(user.id)
    try {
      await authApi.approvePending(user.id)
      setPending((prev) => prev.filter((p) => p.id !== user.id))
      onNotify(`${user.fullName} approved — they can now sign in.`)
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to approve account.")
    } finally {
      setBusyId(null)
    }
  }

  const reject = async (user: AuthUser) => {
    if (!window.confirm(`Reject the signup request from "${user.fullName}"?`)) return
    setBusyId(user.id)
    try {
      await authApi.rejectPending(user.id)
      setPending((prev) => prev.filter((p) => p.id !== user.id))
      onNotify(`${user.fullName}'s request was rejected.`)
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Failed to reject account.")
    } finally {
      setBusyId(null)
    }
  }

  if (loading || pending.length === 0) return null

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-warning-200 bg-warning-50 p-4 shadow-soft">
      <div className="flex items-center gap-2">
        <UserCheck className="size-4 text-warning-700" />
        <h2 className="text-sm font-semibold text-warning-900">
          {pending.length} account request{pending.length === 1 ? "" : "s"} awaiting approval
        </h2>
      </div>
      <div className="flex flex-col gap-2">
        {pending.map((user) => (
          <div
            key={user.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card px-3 py-2 shadow-soft"
          >
            <div className="flex flex-col">
              <span className="text-sm font-medium text-surface-900">{user.fullName}</span>
              <span className="text-xs text-muted-foreground">
                {user.email}
                {user.phone ? ` · ${user.phone}` : ""} · Requested {formatDate(user.createdAt)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={user.role === "wholesaler" ? "brand" : "default"}>{user.role}</Badge>
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === user.id}
                onClick={() => reject(user)}
              >
                <X className="size-3.5" /> Reject
              </Button>
              <Button size="sm" disabled={busyId === user.id} onClick={() => approve(user)}>
                <Check className="size-3.5" /> Approve
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
