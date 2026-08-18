import { RequireAdmin } from "@/components/layout/require-admin"
import { PurchaseDetailPage } from "@/views/purchase-detail-page"

export default function Page() {
  return (
    <RequireAdmin>
      <PurchaseDetailPage />
    </RequireAdmin>
  )
}
