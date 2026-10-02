"use client"

import { type ReactNode, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Award,
  Bell,
  Boxes,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FilePlus,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  NotebookPen,
  PackageSearch,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  Sun,
  Timer,
  Users,
  Wrench,
} from "lucide-react"

import logo from "@/assets/tech-branch-logo.jpeg"
import { SystemAlertBanner } from "@/components/layout/system-alert-banner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth-store"
import type { UserRole } from "@/types/auth"
import { useDashboardData } from "@/lib/use-dashboard-data"
import { ALERT_LINK } from "@/lib/dashboard-metrics"
import { NAV_STATE_KEYS, pushNavState, useLiveSearch } from "@/lib/nav-state"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ALERT_ICON } from "@/components/dashboard/dashboard-ui"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent } from "@/components/ui/sheet"

interface SubNavItem {
  label: string
  path?: string
}

interface NavItem {
  label: string
  icon: React.ComponentType<{ className?: string }>
  path?: string
  children?: SubNavItem[]
  // Omit to show for every role; restrict to a subset when a page shouldn't be visible
  // to Employees (financial/admin sections) — enforced again at the route level.
  roles?: UserRole[]
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Main",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: "/" },
      { label: "Alerts", icon: Bell, path: "/alerts" },
    ],
  },
  {
    label: "Device Management",
    items: [
      { label: "All Devices", icon: Boxes, path: "/stock" },
      { label: "Manual Entry", icon: FilePlus, path: "/stock/new" },
      { label: "IMEI Lookup", icon: Search, path: "/stock/imei-lookup" },
      { label: "Purchase", icon: ShoppingCart, path: "/purchase", roles: ["admin"] },
      { label: "Awaiting Inspection", icon: ClipboardCheck, path: "/awaiting-inspection" },
      { label: "Repair", icon: Wrench, path: "/repair" },
      { label: "Grading & QC", icon: Award, path: "/grading" },
      {
        label: "Data Wipe",
        icon: Timer,
        path: "/data-wipe",
        children: [
          { label: "Ready to List", path: "/ready-to-list" },
          { label: "Ready to Restock", path: "/ready-to-restock" },
          { label: "Listed", path: "/listed" },
        ],
      },
      { label: "Parts Inventory", icon: PackageSearch, path: "/parts" },
    ],
  },
  {
    label: "Sales",
    items: [
      { label: "eBay Integration", icon: ShoppingBag },
      { label: "Sales & Orders", icon: Receipt, path: "/sales-orders", roles: ["admin"] },
      { label: "Wholesale", icon: Store, path: "/wholesalers", roles: ["admin"] },
      { label: "Templates", icon: MessageSquareText, path: "/templates" },
    ],
  },
  {
    label: "Workspace",
    items: [
      { label: "Notes", icon: NotebookPen, path: "/notes" },
      { label: "Tasks", icon: CheckSquare, path: "/tasks" },
      { label: "Reports", icon: FileText, path: "/reports", roles: ["admin"] },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Employees", icon: Users, path: "/employees", roles: ["admin"] },
      { label: "Settings", icon: Settings, path: "/settings", roles: ["admin"] },
    ],
  },
]

function Sidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname() ?? ""
  const router = useRouter()
  const { user, logout } = useAuth()
  const role = user?.role ?? "employee"
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  // Section groups (Main/Device Management/Sales/...) start collapsed — just the section
  // labels show at first, and opening one to navigate within it is an explicit click.
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  // Filter role-gated items per group, then drop any group left with nothing in it
  // (e.g. every item in a group being admin-only, for an Employee viewer).
  const navGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
  })).filter((group) => group.items.length > 0)

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const toggleExpanded = (label: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }

  const toggleGroup = (label: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(label)) next.delete(label)
      else next.add(label)
      return next
    })
  }

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-64"
      )}
    >
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-4">
        <img
          src={logo.src}
          alt="Tech Branch"
          style={{ objectPosition: "50% 15%" }}
          className="size-14 shrink-0 rounded-lg object-cover"
        />
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold text-sidebar-foreground">Tech Branch</div>
            <div className="truncate text-[11px] text-sidebar-muted">Phone Refurbishment System</div>
          </div>
        )}
      </div>

      <nav className="thin-scrollbar flex-1 overflow-y-auto px-3 py-4">
        <div className="flex flex-col gap-4">
          {navGroups.map((group) => {
            const groupOpen = collapsed || expandedGroups.has(group.label)
            return (
            <div key={group.label} className="flex flex-col gap-1.5">
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  className="flex w-full items-center justify-between rounded px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-sidebar-muted/60 uppercase hover:text-sidebar-muted"
                >
                  {group.label}
                  <ChevronDown className={cn("size-3 shrink-0 transition-transform", !groupOpen && "-rotate-90")} />
                </button>
              )}
              {groupOpen && group.items.map((item) => {
            const hasChildren = !!item.children?.length
            const childActive = item.children?.some((c) => c.path !== undefined && pathname === c.path)
            const directActive =
              item.path !== undefined &&
              (pathname === item.path ||
                (item.path !== "/" && pathname.startsWith(`${item.path}/`)))
            const active = directActive || childActive
            const isOpen = expanded.has(item.label)

            const itemClassName = cn(
              "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-[13.5px] font-medium transition-colors",
              active
                ? "text-white shadow-[0_4px_14px_-4px_rgba(20,41,29,0.55)]"
                : item.path
                  ? "text-sidebar-muted hover:bg-sidebar-elevated hover:text-sidebar-foreground"
                  : "cursor-pointer text-sidebar-muted/70 hover:bg-sidebar-elevated hover:text-sidebar-foreground",
              collapsed && "justify-center"
            )
            const itemStyle = active
              ? { background: "linear-gradient(135deg, #a7d98c, #14291d)" }
              : undefined
            const iconClassName = cn(
              "size-[18px] shrink-0",
              // Active icons sit on the filled gradient pill, so they need white,
              // not the sidebar-accent tone (which is for text/icons with no fill behind them).
              active ? "text-white" : "text-sidebar-muted/70 group-hover:text-sidebar-foreground"
            )

            const mainContent = (
              <>
                <item.icon className={iconClassName} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </>
            )
            const mainClassName = "flex min-w-0 flex-1 items-center gap-2.5 outline-none"

            return (
              <div key={item.label}>
                <div className={itemClassName} style={itemStyle}>
                  {item.path ? (
                    <Link href={item.path} className={mainClassName} title={collapsed ? item.label : undefined}>
                      {mainContent}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => hasChildren && toggleExpanded(item.label)}
                      className={mainClassName}
                      title={collapsed ? item.label : undefined}
                    >
                      {mainContent}
                    </button>
                  )}
                  {!collapsed && hasChildren && (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(item.label)}
                      className="shrink-0 rounded p-0.5 hover:bg-white/10"
                      title={isOpen ? "Collapse" : "Expand"}
                    >
                      <ChevronDown className={cn("size-3.5 shrink-0 transition-transform", isOpen && "rotate-180")} />
                    </button>
                  )}
                </div>

                {!collapsed && hasChildren && isOpen && (
                  <div className="mt-0.5 mb-1 ml-[27px] flex flex-col gap-0.5 border-l border-sidebar-border pl-3.5">
                    {item.children!.map((child) => {
                      const childIsActive = child.path !== undefined && pathname === child.path
                      const childClassName = cn(
                        "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors",
                        childIsActive
                          ? "font-medium text-sidebar-accent"
                          : child.path
                            ? "text-sidebar-muted hover:text-sidebar-foreground"
                            : "cursor-default text-sidebar-muted/50"
                      )
                      const dot = (
                        <ChevronRight
                          className={cn(
                            "size-3 shrink-0",
                            childIsActive ? "text-sidebar-accent" : "text-sidebar-muted/50"
                          )}
                        />
                      )
                      return child.path ? (
                        <Link key={child.label} href={child.path} className={childClassName}>
                          {dot}
                          <span className="truncate">{child.label}</span>
                        </Link>
                      ) : (
                        <button key={child.label} type="button" disabled className={childClassName}>
                          {dot}
                          <span className="truncate">{child.label}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
              })}
            </div>
            )
          })}
        </div>
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className={cn("flex items-center gap-2.5 rounded-lg px-1.5 py-1.5", collapsed && "justify-center")}>
          <Avatar className="size-9 shrink-0">
            <AvatarFallback>{(user?.fullName?.trim()?.[0] ?? "?").toUpperCase()}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-sidebar-foreground">
                  {user?.fullName ?? "—"}
                </div>
                <div className="truncate text-[11px] text-sidebar-muted">{role === "admin" ? "Admin" : "Employee"}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-elevated text-sidebar-muted hover:text-sidebar-foreground"
                title="Log out"
              >
                <LogOut className="size-[15px]" />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  )
}

function NotificationsBell() {
  const router = useRouter()
  const { recentAlerts } = useDashboardData()
  const count = recentAlerts.length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative flex size-9 items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100 hover:text-surface-700"
          title={count > 0 ? `${count} notification${count === 1 ? "" : "s"}` : "No notifications"}
        >
          <Bell className="size-[18px]" />
          {count > 0 && (
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-danger-500 ring-2 ring-card" />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="px-2 py-1.5 text-xs font-semibold tracking-wide text-surface-400 uppercase">
          Notifications
        </div>
        {recentAlerts.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">You're all caught up.</p>
        ) : (
          recentAlerts.map((alert) => (
            <DropdownMenuItem
              key={alert.id}
              className="items-start gap-2.5 py-2"
              onClick={() => router.push(ALERT_LINK[alert.id] ?? "/")}
            >
              <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-surface-100">
                {ALERT_ICON[alert.icon]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-surface-800">{alert.title}</div>
                <div className="truncate text-xs text-muted-foreground">{alert.subtitle}</div>
              </div>
            </DropdownMenuItem>
          ))
        )}
        {recentAlerts.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/alerts")} className="justify-center text-xs font-medium">
              View All Alerts
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  // resolvedTheme is unknown on the server and during the first client render
  // (next-themes only resolves "system" after mount) — render a neutral icon
  // until then instead of guessing, to avoid a hydration mismatch.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const isDark = mounted && resolvedTheme === "dark"

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="flex size-9 items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100 hover:text-surface-700"
      title={mounted ? (isDark ? "Switch to light mode" : "Switch to dark mode") : undefined}
    >
      {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  )
}

// Pages that can filter their own content from the shared search value (useLiveSearch) —
// searching from any of these stays put. Anywhere else (Dashboard, Settings, a page with no
// searchable list of its own) falls back to the old behavior of jumping to the Stock List.
const SEARCH_AWARE_PATHS = ["/stock", "/repair", "/awaiting-inspection", "/data-wipe", "/grading", "/sales-orders"]

function Topbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const role = user?.role ?? "employee"
  const [searchValue, setSearchValue] = useLiveSearch()

  const runSearch = () => {
    const term = searchValue.trim()
    if (!term) return
    // Stock List still reads this the old way (a one-time handoff, applied via
    // subscribeNavState if already on the page) — pushing it unconditionally costs nothing
    // on pages that don't consume it. useLiveSearch (searchValue itself) already covers
    // every other search-aware page live, as the user types, no Enter needed there.
    pushNavState(NAV_STATE_KEYS.presetSearch, term)
    if (SEARCH_AWARE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return
    router.push("/stock")
  }

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-surface-200 bg-card px-4">
      <button
        type="button"
        onClick={onToggleSidebar}
        className="hidden size-9 items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100 hover:text-surface-700 lg:flex"
      >
        <Menu className="size-[18px]" />
      </button>
      <div className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-surface-400" />
        <Input
          placeholder="Search devices by SKU, IMEI, model, supplier…"
          className="h-9 rounded-lg bg-surface-50 pl-9"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") runSearch()
          }}
        />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <NotificationsBell />
        <div className="mx-1 h-6 w-px bg-surface-200" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-surface-100">
              <Avatar className="size-8">
                <AvatarFallback>{(user?.fullName?.trim()?.[0] ?? "?").toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="hidden text-left leading-tight sm:block">
                <div className="text-[13px] font-medium text-surface-800">{user?.fullName ?? "—"}</div>
                <div className="text-[11px] text-surface-500">{role === "admin" ? "Super Admin" : "Staff"}</div>
              </div>
              <ChevronDown className="size-3.5 text-surface-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {role === "admin" && (
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <Settings /> Account Settings
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

// A handful of one-tap shortcuts for the phone-width bottom bar — kept role-safe (no
// admin-only pages) since both Employees and Admins land on this same nav. Everything
// else lives behind "More", which opens the full sidebar nav as a slide-in drawer.
const MOBILE_NAV_ITEMS: { label: string; icon: React.ComponentType<{ className?: string }>; path: string }[] = [
  { label: "Home", icon: LayoutDashboard, path: "/" },
  { label: "Devices", icon: Boxes, path: "/stock" },
  { label: "Repair", icon: Wrench, path: "/repair" },
  { label: "Tasks", icon: CheckSquare, path: "/tasks" },
]

function MobileBottomNav({ onMore }: { onMore: () => void }) {
  const pathname = usePathname() ?? ""

  return (
    <nav className="flex shrink-0 items-center justify-around border-t border-sidebar-border bg-sidebar px-1 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+6px)] lg:hidden">
      {MOBILE_NAV_ITEMS.map((item) => {
        const active = pathname === item.path || (item.path !== "/" && pathname.startsWith(`${item.path}/`))
        return (
          <Link
            key={item.path}
            href={item.path}
            className={cn(
              "flex min-w-[58px] flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition-colors",
              active ? "text-sidebar-accent" : "text-sidebar-muted"
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        )
      })}
      <button
        type="button"
        onClick={onMore}
        className="flex min-w-[58px] flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-semibold text-sidebar-muted transition-colors"
      >
        <Menu className="size-5" />
        More
      </button>
    </nav>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const pathname = usePathname()

  // Auto-close the mobile drawer on navigation so tapping a link doesn't leave it open
  // behind the new page.
  useEffect(() => setMobileNavOpen(false), [pathname])

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <SystemAlertBanner />
      <div className="hidden h-full lg:flex">
        <Sidebar collapsed={collapsed} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onToggleSidebar={() => setCollapsed((c) => !c)} />
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
        <MobileBottomNav onMore={() => setMobileNavOpen(true)} />
      </div>
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" widthClassName="w-64" showClose={false} className="p-0">
          <Sidebar collapsed={false} />
        </SheetContent>
      </Sheet>
    </div>
  )
}
