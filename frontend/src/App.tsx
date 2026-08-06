import { Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/app-shell"
import { DeviceStoreProvider } from "@/lib/device-store"
import { DashboardPage } from "@/pages/dashboard-page"
import { GradingPage } from "@/pages/grading-page"
import { ImeiLookupPage } from "@/pages/imei-lookup-page"
import { ManualEntryPage } from "@/pages/manual-entry-page"
import { ReportsPage } from "@/pages/reports-page"
import { StockListPage } from "@/pages/stock-list-page"

function App() {
  return (
    <DeviceStoreProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/stock" element={<StockListPage />} />
          <Route path="/stock/new" element={<ManualEntryPage />} />
          <Route path="/stock/imei-lookup" element={<ImeiLookupPage />} />
          <Route path="/grading" element={<GradingPage />} />
          <Route path="/reports" element={<ReportsPage />} />
        </Routes>
      </AppShell>
    </DeviceStoreProvider>
  )
}

export default App
