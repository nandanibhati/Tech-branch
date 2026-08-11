import { RequireAdmin } from "@/components/layout/require-admin"
import { SettingsPage } from "@/views/settings-page"

export default function Page() {
  return (
    <RequireAdmin>
      <SettingsPage />
    </RequireAdmin>
  )
}
