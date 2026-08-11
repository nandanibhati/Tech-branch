import { RequireAdmin } from "@/components/layout/require-admin"
import { ReportsPage } from "@/views/reports-page"

export default function Page() {
  return (
    <RequireAdmin>
      <ReportsPage />
    </RequireAdmin>
  )
}
