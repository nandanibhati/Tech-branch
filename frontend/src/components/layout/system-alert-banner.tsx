"use client"

import { AlertTriangle, X } from "lucide-react"

import { dismissSystemAlert, useSystemAlerts } from "@/lib/system-alerts"

export function SystemAlertBanner() {
  const alerts = useSystemAlerts()
  if (alerts.length === 0) return null

  return (
    <div className="pointer-events-none fixed top-3 left-1/2 z-[100] flex w-full max-w-md -translate-x-1/2 flex-col gap-2 px-3">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="pointer-events-auto flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-3 text-sm text-danger-800 shadow-elevated"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger-600" />
          <span className="flex-1">{alert.message}</span>
          <button
            type="button"
            onClick={() => dismissSystemAlert(alert.id)}
            className="shrink-0 rounded p-0.5 text-danger-500 hover:bg-danger-100 hover:text-danger-700"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
