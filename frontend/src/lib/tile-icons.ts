import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock,
  Lock,
  LockOpen,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  ShoppingBag,
  Smartphone,
  Tag,
  Timer,
  Truck,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react"

import type { TileIconKey } from "@/types/tiles"

export const TILE_ICONS: Record<TileIconKey, LucideIcon> = {
  Boxes,
  Wrench,
  Tag,
  PackageCheck,
  Lock,
  LockOpen,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Truck,
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Wallet,
  ShoppingBag,
  ShieldAlert,
  Timer,
}

export const TILE_ICON_KEYS = Object.keys(TILE_ICONS) as TileIconKey[]
