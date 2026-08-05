import { Smartphone } from "lucide-react"

import { cn } from "@/lib/utils"

const MANUFACTURER_TINT: Record<string, string> = {
  APPLE: "from-surface-200 to-surface-100 text-surface-600",
  SAMSUNG: "from-info-50 to-brand-50 text-info-600",
  GOOGLE: "from-success-50 to-brand-50 text-success-600",
  DORO: "from-warning-50 to-surface-100 text-warning-600",
}

export function DeviceImage({
  manufacturer,
  className,
}: {
  manufacturer: string
  className?: string
}) {
  const tint = MANUFACTURER_TINT[manufacturer] ?? "from-brand-50 to-surface-100 text-brand-600"
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-xl border border-surface-200 bg-gradient-to-br",
        tint,
        className
      )}
    >
      <Smartphone className="size-10" strokeWidth={1.5} />
    </div>
  )
}
