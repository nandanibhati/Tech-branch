"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { AppShell } from "@/components/layout/app-shell"
import { ErrorScreen, LoadingScreen } from "@/components/layout/status-screen"
import { AlertStoreProvider, useAlertStore } from "@/lib/alert-store"
import { DeviceStoreProvider, useDeviceStore } from "@/lib/device-store"
import { EmployeeStoreProvider, useEmployeeStore } from "@/lib/employee-store"
import { useAuth } from "@/lib/auth-store"
import { NoteStoreProvider, useNoteStore } from "@/lib/note-store"
import { OrderStoreProvider, useOrderStore } from "@/lib/order-store"
import { PartsStoreProvider, usePartsStore } from "@/lib/parts-store"
import { PurchaseOrderStoreProvider, usePurchaseOrderStore } from "@/lib/purchase-order-store"
import { SettingsStoreProvider } from "@/lib/settings-store"
import { TaskStoreProvider, useTaskStore } from "@/lib/task-store"
import { TemplateStoreProvider, useTemplateStore } from "@/lib/template-store"

// Every route under app/(dashboard) needs a signed-in user before it's safe
// to mount the data stores below (they start fetching from protected API
// routes immediately on mount, which would 401 for a logged-out visitor).
function AuthGate({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (status !== "ready") return
    if (!user) router.replace("/login")
    // Wholesaler accounts get their own standalone page (outside this whole provider
    // tree) — never mount the normal device/order/etc. stores for them at all. Those now
    // 403 on the backend for this role anyway (see SecurityConfig), which would otherwise
    // just surface as a confusing error screen instead of routing them where they belong.
    else if (user.role === "wholesaler") router.replace("/wholesale")
  }, [status, user, router])

  if (status === "loading" || !user || user.role === "wholesaler") {
    return <LoadingScreen label="Checking your session…" />
  }

  return children
}

// None of the resource stores block rendering themselves anymore (each mounts and starts
// fetching immediately), so their network requests all fire in parallel instead of one
// sequential chain. Only the device store gates the initial "Loading your data…" screen —
// it's the one nearly every page depends on immediately; the rest (orders, parts, notes,
// tasks, employees, alerts, purchase orders, templates) populate in the background once
// they arrive, so one slow/large endpoint doesn't hold the whole app hostage on login.
// Errors on any of them still surface immediately rather than failing silently.
function DataLoadingGate({ children }: { children: ReactNode }) {
  const { logout } = useAuth()
  const router = useRouter()
  const device = useDeviceStore()
  const purchaseOrder = usePurchaseOrderStore()
  const parts = usePartsStore()
  const order = useOrderStore()
  const template = useTemplateStore()
  const note = useNoteStore()
  const task = useTaskStore()
  const employee = useEmployeeStore()
  const alert = useAlertStore()

  const stores = [device, purchaseOrder, parts, order, template, note, task, employee, alert]
  const firstError = stores.find((s) => s.status === "error")
  if (firstError) {
    return (
      <ErrorScreen
        message={firstError.error ?? "Unknown error"}
        onLogout={() => {
          logout()
          router.replace("/login")
        }}
      />
    )
  }

  const stillLoading = device.status === "loading"
  if (stillLoading) return <LoadingScreen label="Loading your data…" />

  return children
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <SettingsStoreProvider>
        <DeviceStoreProvider>
          <PurchaseOrderStoreProvider>
            <PartsStoreProvider>
              <OrderStoreProvider>
                <TemplateStoreProvider>
                  <NoteStoreProvider>
                    <TaskStoreProvider>
                      <EmployeeStoreProvider>
                        <AlertStoreProvider>
                          <DataLoadingGate>
                            <AppShell>{children}</AppShell>
                          </DataLoadingGate>
                        </AlertStoreProvider>
                      </EmployeeStoreProvider>
                    </TaskStoreProvider>
                  </NoteStoreProvider>
                </TemplateStoreProvider>
              </OrderStoreProvider>
            </PartsStoreProvider>
          </PurchaseOrderStoreProvider>
        </DeviceStoreProvider>
      </SettingsStoreProvider>
    </AuthGate>
  )
}
