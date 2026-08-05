import { Route, Routes } from "react-router-dom"

import { AppShell } from "@/components/layout/app-shell"
import { DashboardPage } from "@/pages/dashboard-page"
import { StockListPage } from "@/pages/stock-list-page"

function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/stock" element={<StockListPage />} />
      </Routes>
    </AppShell>
  )
}

export default App
