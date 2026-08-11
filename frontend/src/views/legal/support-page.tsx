import { LegalPageShell } from "@/views/legal/legal-page-shell"

export function SupportPage() {
  return (
    <LegalPageShell title="Support">
      <p>
        This page is a starting-point placeholder — replace it with real contact details once they&apos;re
        finalized (an email address and/or phone number, e.g. set on the Settings page inside the app).
      </p>
      <h2>Having trouble signing in?</h2>
      <p>
        Ask a Tech Branch admin to check your account email is correct, or to reset your access if you&apos;ve
        forgotten your password.
      </p>
      <h2>Found a bug or have a feature request?</h2>
      <p>Pass it along to whoever manages the Tech Branch system on your team.</p>
    </LegalPageShell>
  )
}
