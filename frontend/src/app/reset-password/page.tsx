import { Suspense } from "react"

import { ResetPasswordPage } from "@/views/reset-password-page"

export default function Page() {
  // useSearchParams (to read ?token=) requires a Suspense boundary for static rendering.
  return (
    <Suspense>
      <ResetPasswordPage />
    </Suspense>
  )
}
