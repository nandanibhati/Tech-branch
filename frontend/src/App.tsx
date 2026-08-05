import { Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/app-shell"
import { DeviceStoreProvider } from "@/lib/device-store"
import { DashboardPage } from "@/pages/dashboard-page"
import { ManualEntryPage } from "@/pages/manual-entry-page"
import { StockListPage } from "@/pages/stock-list-page"
import { StockOverviewPage } from "@/pages/stock-overview-page"

function App() {
  return (
    <DeviceStoreProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/stock" element={<StockListPage />} />
          <Route path="/stock/new" element={<ManualEntryPage />} />
          <Route path="/stock/overview" element={<StockOverviewPage />} />
        </Routes>
      </AppShell>
    </DeviceStoreProvider>
  )
}

export default App
