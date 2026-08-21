"use client"

import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { BellOff, Plus, X } from "lucide-react"

import { ALERT_ICON } from "@/components/dashboard/dashboard-ui"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Toast, type ToastState } from "@/components/ui/toast"
import { useAlertStore } from "@/lib/alert-store"
import { ALERT_LINK } from "@/lib/dashboard-metrics"
import { useAuth } from "@/lib/auth-store"
import { useDashboardData } from "@/lib/use-dashboard-data"
import type { CustomAlert } from "@/types/alert"

export function AlertsPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { recentAlerts } = useDashboardData()
  const { alerts: customAlerts, addAlert, removeAlert } = useAlertStore()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [subtitle, setSubtitle] = useState("")
  const [icon, setIcon] = useState<CustomAlert["icon"]>("info")
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  const totalCount = recentAlerts.length + customAlerts.length

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setSubmitting(true)
    try {
      await addAlert({
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        icon,
        createdBy: user?.fullName,
      })
      setSheetOpen(false)
      setTitle("")
      setSubtitle("")
      setIcon("info")
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to add alert.", "info")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDismiss = async (alert: CustomAlert) => {
    try {
      await removeAlert(alert.id)
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to dismiss alert.", "info")
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Alerts</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {totalCount === 0
                ? "Nothing needs attention right now."
                : `${totalCount} thing${totalCount === 1 ? "" : "s"} need${totalCount === 1 ? "s" : ""} attention.`}
            </p>
          </div>
          <Button size="sm" onClick={() => setSheetOpen(true)}>
            <Plus className="size-4" /> Add Alert
          </Button>
        </div>

        {totalCount === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-surface-200 bg-card p-12 text-center shadow-soft">
            <BellOff className="size-8 text-surface-300" />
            <p className="text-sm font-medium text-surface-600">You're all caught up.</p>
            <p className="text-xs text-muted-foreground">
              Low stock, QC failures, overdue data wipes, and iCloud-locked devices will show up here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {customAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center gap-3 rounded-xl border border-surface-200 bg-card p-4 shadow-soft"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-100">
                  {ALERT_ICON[alert.icon]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-surface-800">{alert.title}</div>
                  {alert.subtitle && <div className="truncate text-xs text-muted-foreground">{alert.subtitle}</div>}
                </div>
                <Button variant="ghost" size="icon" title="Dismiss" onClick={() => handleDismiss(alert)}>
                  <X className="size-4" />
                </Button>
              </div>
            ))}
            {recentAlerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => router.push(ALERT_LINK[alert.id] ?? "/")}
                className="flex items-center gap-3 rounded-xl border border-surface-200 bg-card p-4 text-left shadow-soft transition-colors hover:bg-surface-50"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-100">
                  {ALERT_ICON[alert.icon]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-surface-800">{alert.title}</div>
                  <div className="truncate text-xs text-muted-foreground">{alert.subtitle}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent widthClassName="w-full sm:max-w-md">
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader>
              <SheetTitle>Add Alert</SheetTitle>
              <SheetDescription>Add a custom reminder that shows up here until dismissed.</SheetDescription>
            </SheetHeader>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="alertTitle">Title *</Label>
                <Input
                  id="alertTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Call supplier about missing invoice"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="alertSubtitle">Details</Label>
                <Input
                  id="alertSubtitle"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="alertIcon">Type</Label>
                <Select value={icon} onValueChange={(v) => setIcon(v as CustomAlert["icon"])}>
                  <SelectTrigger id="alertIcon" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="success">Success</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <SheetFooter>
              <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting || !title.trim()}>
                {submitting ? "Adding…" : "Add Alert"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
