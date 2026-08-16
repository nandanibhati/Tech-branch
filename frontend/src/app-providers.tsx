"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { AppShell } from "@/components/layout/app-shell"
import { LoadingScreen } from "@/components/layout/status-screen"
import { DeviceStoreProvider } from "@/lib/device-store"
import { EmployeeStoreProvider } from "@/lib/employee-store"
import { useAuth } from "@/lib/auth-store"
import { NoteStoreProvider } from "@/lib/note-store"
import { OrderStoreProvider } from "@/lib/order-store"
import { PartsStoreProvider } from "@/lib/parts-store"
import { PurchaseOrderStoreProvider } from "@/lib/purchase-order-store"
import { SettingsStoreProvider } from "@/lib/settings-store"
import { TemplateStoreProvider } from "@/lib/template-store"

// Every route under app/(dashboard) needs a signed-in user before it's safe
// to mount the data stores below (they start fetching from protected API
// routes immediately on mount, which would 401 for a logged-out visitor).
function AuthGate({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (status === "ready" && !user) router.replace("/login")
  }, [status, user, router])

  if (status === "loading" || !user) return <LoadingScreen label="Checking your session…" />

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
                    <EmployeeStoreProvider>
                      <AppShell>{children}</AppShell>
                    </EmployeeStoreProvider>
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
