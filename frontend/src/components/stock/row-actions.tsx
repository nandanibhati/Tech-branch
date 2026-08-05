import {
  Clock,
  Eye,
  MoreHorizontal,
  Pencil,
  ShoppingBag,
  Trash2,
  Wrench,
  ClipboardCheck,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Device } from "@/types/device"

export function RowActionsMenu({
  device,
  onOpenDevice,
}: {
  device: Device
  onOpenDevice: (device: Device, tab?: string) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 opacity-0 group-hover/row:opacity-100 data-[state=open]:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => onOpenDevice(device, "device")}>
          <Eye /> View
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenDevice(device, "device")}>
          <Pencil /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenDevice(device, "repair")}>
          <Clock /> Timeline
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenDevice(device, "repair")}>
          <Wrench /> Repair History
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenDevice(device, "qc")}>
          <ClipboardCheck /> QC
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenDevice(device, "sales")}>
          <ShoppingBag /> eBay Listing
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
