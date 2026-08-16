"use client"

import { useRouter } from "next/navigation"
import { BellOff } from "lucide-react"

import { ALERT_ICON } from "@/components/dashboard/dashboard-ui"
import { ALERT_LINK } from "@/lib/dashboard-metrics"
import { useDashboardData } from "@/lib/use-dashboard-data"

export function AlertsPage() {
  const router = useRouter()
  const { recentAlerts } = useDashboardData()

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Alerts</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {recentAlerts.length === 0
              ? "Nothing needs attention right now."
              : `${recentAlerts.length} thing${recentAlerts.length === 1 ? "" : "s"} need${recentAlerts.length === 1 ? "s" : ""} attention.`}
          </p>
        </div>

        {recentAlerts.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-surface-200 bg-card p-12 text-center shadow-soft">
            <BellOff className="size-8 text-surface-300" />
            <p className="text-sm font-medium text-surface-600">You're all caught up.</p>
            <p className="text-xs text-muted-foreground">
              Low stock, QC failures, overdue data wipes, and iCloud-locked devices will show up here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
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
    </div>
  )
}
