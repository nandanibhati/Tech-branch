import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { PURCHASE_ORDER_STATUS_META, type PurchaseOrderStatus } from "@/types/purchase-order"

const TONE_VARIANT = {
  neutral: "default",
  info: "info",
  warning: "warning",
  success: "success",
  danger: "danger",
  brand: "brand",
} as const

export function PurchaseOrderStatusChip({ status }: { status: PurchaseOrderStatus }) {
  const meta = PURCHASE_ORDER_STATUS_META[status]
  return (
    <Badge variant={TONE_VARIANT[meta.tone]} className="rounded-full px-2.5">
      <span
        className={cn(
          "size-1.5 rounded-full",
          meta.tone === "success" && "bg-success-500",
          meta.tone === "warning" && "bg-warning-500",
          meta.tone === "danger" && "bg-danger-500",
          meta.tone === "info" && "bg-accent-blue-500",
          meta.tone === "brand" && "bg-brand-500",
          meta.tone === "neutral" && "bg-surface-400"
        )}
      />
      {meta.label}
    </Badge>
  )
}
