import Link from "next/link"
import { ArrowRight, CheckCircle2, AlertTriangle, ShoppingBag } from "lucide-react"

import type { GradeLetter } from "@/types/device"

// Same fixed categorical order used for Orders by Channel and Brand Distribution donuts.
export const CATEGORY_COLORS = ["#7fa0d6", "#e6ae7b", "#7fb088", "#e0ad63", "#a684c4"]
export const FALLBACK_COLOR = "#8b899f"
export const GRADE_COLORS: Record<GradeLetter, string> = {
  A: "#7fb088",
  B: "#7fa0d6",
  C: "#e0ad63",
  D: "#d98f8f",
  E: "#8c7f88",
}

export const STATUS_BADGE: Record<string, "success" | "warning" | "info" | "danger" | "default"> = {
  Paid: "success",
  Delivered: "success",
  Received: "success",
  Shipped: "info",
  "In Transit": "info",
  Pending: "warning",
  "Payment Pending": "warning",
  Low: "warning",
  Cancelled: "danger",
  Critical: "danger",
}

export function CardShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-surface-200 bg-card p-4 shadow-soft ${className ?? ""}`}>{children}</div>
  )
}

export function CardHeader({ title, icon, viewAllHref }: { title: string; icon?: React.ReactNode; viewAllHref?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-surface-900">
        {icon}
        {title}
      </h3>
      {viewAllHref && (
        <Link
          href={viewAllHref}
          className="flex items-center gap-0.5 text-xs font-medium text-brand-600 hover:text-brand-700"
        >
          View All <ArrowRight className="size-3" />
        </Link>
      )}
    </div>
  )
}

export const ALERT_ICON = {
  warning: <AlertTriangle className="size-4 text-warning-600" />,
  info: <ShoppingBag className="size-4 text-info-600" />,
  success: <CheckCircle2 className="size-4 text-success-600" />,
}
