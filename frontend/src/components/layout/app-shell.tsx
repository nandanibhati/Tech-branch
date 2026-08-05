import { type ReactNode, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import {
  Bell,
  Boxes,
  ChevronDown,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  Menu,
  PackageSearch,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Users,
  Wrench,
  Zap,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface NavItem {
  label: string
  icon: React.ComponentType<{ className?: string }>
  path?: string
  count?: number
}

interface NavSection {
  label: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: "",
    items: [{ label: "Dashboard", icon: LayoutDashboard, path: "/" }],
  },
  {
    label: "Inventory",
    items: [
      { label: "Stock List", icon: Boxes, path: "/stock" },
      { label: "Manual Entry", icon: FilePlus2, path: "/stock/new" },
      { label: "Batch Intake", icon: PackageSearch },
      { label: "Low Stock Alerts", icon: ShieldCheck },
    ],
  },
  {
    label: "Repairs",
    items: [
      { label: "Repair Queue", icon: Wrench, count: 14 },
      { label: "Technicians", icon: Users },
      { label: "Quality Control", icon: ClipboardCheck },
    ],
  },
  {
    label: "Sales Channels",
    items: [
      { label: "eBay Orders", icon: ShoppingBag, count: 128 },
      { label: "All Orders", icon: ShoppingCart },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Purchases", icon: Truck },
      { label: "Reports", icon: Receipt },
    ],
  },
  {
    label: "Admin",
    items: [
      { label: "Users & Roles", icon: Users },
      { label: "Settings", icon: Settings },
    ],
  },
]

function Sidebar({ collapsed }: { collapsed: boolean }) {
  const location = useLocation()

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-64"
      )}
    >
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-accent-blue-600 shadow-[0_4px_14px_-4px_rgba(93,60,224,0.6)]">
          <Zap className="size-5 text-white" fill="currentColor" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold text-sidebar-foreground">Tech Branch</div>
            <div className="truncate text-[11px] text-sidebar-muted">Invent. Manage. Grow.</div>
          </div>
        )}
      </div>

      <nav className="thin-scrollbar flex-1 overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section, i) => (
          <div key={i} className={cn(i > 0 && "mt-5")}>
            {section.label && !collapsed && (
              <div className="mb-1.5 px-2.5 text-[10.5px] font-semibold tracking-wider text-sidebar-muted uppercase">
                {section.label}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = item.path !== undefined && location.pathname === item.path
                const itemClassName = cn(
                  "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-sidebar-active text-white shadow-[0_4px_14px_-4px_rgba(91,60,224,0.5)]"
                    : item.path
                      ? "text-sidebar-muted hover:bg-sidebar-elevated hover:text-sidebar-foreground"
                      : "cursor-default text-sidebar-muted/50",
                  collapsed && "justify-center"
                )
                const iconClassName = cn(
                  "size-[18px] shrink-0",
                  active ? "text-sidebar-accent" : "text-sidebar-muted/70 group-hover:text-sidebar-foreground"
                )
                const content = (
                  <>
                    <item.icon className={iconClassName} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {!collapsed && item.count !== undefined && (
                      <span className="ml-auto rounded-full bg-tile-orange-chip-to/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {item.count}
                      </span>
                    )}
                  </>
                )
                return item.path ? (
                  <Link key={item.label} to={item.path} className={itemClassName} title={collapsed ? item.label : undefined}>
                    {content}
                  </Link>
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    disabled
                    className={itemClassName}
                    title={collapsed ? `${item.label} — coming soon` : undefined}
                  >
                    {content}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  )
}

function Topbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-surface-200 bg-card px-4">
      <button
        type="button"
        onClick={onToggleSidebar}
        className="flex size-9 items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100 hover:text-surface-700"
      >
        <Menu className="size-[18px]" />
      </button>
      <div className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-surface-400" />
        <Input placeholder="Search products, orders, SKU, suppliers…" className="h-9 rounded-lg bg-surface-50 pl-9" />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          className="relative flex size-9 items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100 hover:text-surface-700"
        >
          <Bell className="size-[18px]" />
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-danger-500 ring-2 ring-card" />
        </button>
        <div className="mx-1 h-6 w-px bg-surface-200" />
        <button type="button" className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-surface-100">
          <Avatar className="size-8">
            <AvatarFallback>A</AvatarFallback>
          </Avatar>
          <div className="hidden text-left leading-tight sm:block">
            <div className="text-[13px] font-medium text-surface-800">Admin</div>
            <div className="text-[11px] text-surface-500">Super Admin</div>
          </div>
          <ChevronDown className="size-3.5 text-surface-400" />
        </button>
      </div>
    </header>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onToggleSidebar={() => setCollapsed((c) => !c)} />
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    </div>
  )
}
