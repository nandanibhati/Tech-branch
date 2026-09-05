import { RequireAdmin } from "@/components/layout/require-admin"
import { WholesaleManagePage } from "@/views/wholesale-manage-page"

export default function Page() {
  return (
    <RequireAdmin>
      <WholesaleManagePage />
    </RequireAdmin>
  )
}
