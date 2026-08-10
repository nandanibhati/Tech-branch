"use client"

import type { ReactNode } from "react"

import { AppShell } from "@/components/layout/app-shell"
import { DeviceStoreProvider } from "@/lib/device-store"
import { EmployeeStoreProvider } from "@/lib/employee-store"
import { OrderStoreProvider } from "@/lib/order-store"
import { PartsStoreProvider } from "@/lib/parts-store"
import { PurchaseOrderStoreProvider } from "@/lib/purchase-order-store"
import { RoleStoreProvider } from "@/lib/role-store"
import { SettingsStoreProvider } from "@/lib/settings-store"
import { TemplateStoreProvider } from "@/lib/template-store"

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <RoleStoreProvider>
      <SettingsStoreProvider>
        <DeviceStoreProvider>
          <PurchaseOrderStoreProvider>
            <PartsStoreProvider>
              <OrderStoreProvider>
                <TemplateStoreProvider>
                  <EmployeeStoreProvider>
                    <AppShell>{children}</AppShell>
                  </EmployeeStoreProvider>
                </TemplateStoreProvider>
              </OrderStoreProvider>
            </PartsStoreProvider>
          </PurchaseOrderStoreProvider>
        </DeviceStoreProvider>
      </SettingsStoreProvider>
    </RoleStoreProvider>
  )
}
