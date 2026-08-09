import { Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/app-shell"
import { RequireAdmin } from "@/components/layout/require-admin"
import { DeviceStoreProvider } from "@/lib/device-store"
import { EmployeeStoreProvider } from "@/lib/employee-store"
import { OrderStoreProvider } from "@/lib/order-store"
import { PartsStoreProvider } from "@/lib/parts-store"
import { PurchaseOrderStoreProvider } from "@/lib/purchase-order-store"
import { useRole, RoleStoreProvider } from "@/lib/role-store"
import { SettingsStoreProvider } from "@/lib/settings-store"
import { TemplateStoreProvider } from "@/lib/template-store"
import { DashboardPage } from "@/pages/dashboard-page"
import { DataWipePage } from "@/pages/data-wipe-page"
import { EmployeeDashboardPage } from "@/pages/employee-dashboard-page"
import { EmployeesPage } from "@/pages/employees-page"
import { GradingPage } from "@/pages/grading-page"
import { ImeiLookupPage } from "@/pages/imei-lookup-page"
import { ManualEntryPage } from "@/pages/manual-entry-page"
import { PartsPage } from "@/pages/parts-page"
import { PurchaseDetailPage } from "@/pages/purchase-detail-page"
import { PurchasePage } from "@/pages/purchase-page"
import { QualityCheckPage } from "@/pages/quality-check-page"
import { ReportsPage } from "@/pages/reports-page"
import { SalesOrdersPage } from "@/pages/sales-orders-page"
import { SettingsPage } from "@/pages/settings-page"
import { StockListPage } from "@/pages/stock-list-page"
import { TemplatesPage } from "@/pages/templates-page"

function HomeRoute() {
  const { role } = useRole()
  return role === "admin" ? <DashboardPage /> : <EmployeeDashboardPage />
}

function App() {
  return (
    <RoleStoreProvider>
      <SettingsStoreProvider>
        <DeviceStoreProvider>
          <PurchaseOrderStoreProvider>
            <PartsStoreProvider>
              <OrderStoreProvider>
                <TemplateStoreProvider>
                  <EmployeeStoreProvider>
                    <AppShell>
                      <Routes>
                        <Route path="/" element={<HomeRoute />} />
                        <Route path="/stock" element={<StockListPage />} />
                        <Route path="/stock/new" element={<ManualEntryPage />} />
                        <Route path="/stock/imei-lookup" element={<ImeiLookupPage />} />
                        <Route path="/grading" element={<GradingPage />} />
                        <Route path="/data-wipe" element={<DataWipePage />} />
                        <Route path="/reports" element={<RequireAdmin><ReportsPage /></RequireAdmin>} />
                        <Route path="/purchase" element={<PurchasePage />} />
                        <Route path="/purchase/:id" element={<PurchaseDetailPage />} />
                        <Route path="/parts" element={<PartsPage />} />
                        <Route path="/quality-check" element={<QualityCheckPage />} />
                        <Route path="/sales-orders" element={<RequireAdmin><SalesOrdersPage /></RequireAdmin>} />
                        <Route path="/templates" element={<TemplatesPage />} />
                        <Route path="/employees" element={<RequireAdmin><EmployeesPage /></RequireAdmin>} />
                        <Route path="/settings" element={<RequireAdmin><SettingsPage /></RequireAdmin>} />
                      </Routes>
                    </AppShell>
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

export default App
