import { RequireAdmin } from "@/components/layout/require-admin"
import { SalesOrdersPage } from "@/views/sales-orders-page"

export default function Page() {
  return (
    <RequireAdmin>
      <SalesOrdersPage />
    </RequireAdmin>
  )
}
