import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-surface-100 text-surface-700 border-surface-200",
        brand: "bg-brand-50 text-brand-700 border-brand-200",
        success: "bg-success-50 text-success-700 border-success-500/20",
        warning: "bg-warning-50 text-warning-700 border-warning-500/20",
        danger: "bg-danger-50 text-danger-700 border-danger-500/20",
        info: "bg-info-50 text-info-600 border-info-500/20",
        outline: "bg-transparent text-foreground border-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
