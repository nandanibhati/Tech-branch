import { useEffect } from "react"
import { CheckCircle2, Info } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ToastState {
  id: number
  message: string
  variant?: "success" | "info"
}

export function Toast({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 2600)
    return () => clearTimeout(t)
  }, [toast.id, onDismiss])

  const Icon = toast.variant === "info" ? Info : CheckCircle2

  return (
    <div
      className={cn(
        "fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-lg border border-surface-200 bg-surface-900 px-4 py-2.5 text-sm text-white shadow-elevated animate-slide-in-top"
      )}
    >
      <Icon className="size-4 text-success-500" />
      {toast.message}
    </div>
  )
}
