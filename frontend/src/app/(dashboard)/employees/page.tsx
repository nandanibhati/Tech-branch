import { RequireAdmin } from "@/components/layout/require-admin"
import { EmployeesPage } from "@/views/employees-page"

export default function Page() {
  return (
    <RequireAdmin>
      <EmployeesPage />
    </RequireAdmin>
  )
}
