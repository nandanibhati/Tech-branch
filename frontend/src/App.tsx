import { Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/app-shell"
import { DeviceStoreProvider } from "@/lib/device-store"
import { OrderStoreProvider } from "@/lib/order-store"
import { PartsStoreProvider } from "@/lib/parts-store"
import { PurchaseOrderStoreProvider } from "@/lib/purchase-order-store"
import { SettingsStoreProvider } from "@/lib/settings-store"
import { TemplateStoreProvider } from "@/lib/template-store"
import { DashboardPage } from "@/pages/dashboard-page"
import { DataWipePage } from "@/pages/data-wipe-page"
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

function App() {
  return (
    <SettingsStoreProvider>
      <DeviceStoreProvider>
        <PurchaseOrderStoreProvider>
          <PartsStoreProvider>
            <OrderStoreProvider>
              <TemplateStoreProvider>
                <AppShell>
                  <Routes>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/stock" element={<StockListPage />} />
                    <Route path="/stock/new" element={<ManualEntryPage />} />
                    <Route path="/stock/imei-lookup" element={<ImeiLookupPage />} />
                    <Route path="/grading" element={<GradingPage />} />
                    <Route path="/data-wipe" element={<DataWipePage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                    <Route path="/purchase" element={<PurchasePage />} />
                    <Route path="/purchase/:id" element={<PurchaseDetailPage />} />
                    <Route path="/parts" element={<PartsPage />} />
                    <Route path="/quality-check" element={<QualityCheckPage />} />
                    <Route path="/sales-orders" element={<SalesOrdersPage />} />
                    <Route path="/templates" element={<TemplatesPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Routes>
                </AppShell>
              </TemplateStoreProvider>
            </OrderStoreProvider>
          </PartsStoreProvider>
        </PurchaseOrderStoreProvider>
      </DeviceStoreProvider>
    </SettingsStoreProvider>
  )
}

export default App
