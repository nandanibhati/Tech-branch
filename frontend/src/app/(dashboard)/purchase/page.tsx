import { RequireAdmin } from "@/components/layout/require-admin"
import { PurchasePage } from "@/views/purchase-page"

export default function Page() {
  return (
    <RequireAdmin>
      <PurchasePage />
    </RequireAdmin>
  )
}
