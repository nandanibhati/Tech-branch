import { LegalPageShell } from "@/views/legal/legal-page-shell"

export function TermsPage() {
  return (
    <LegalPageShell title="Terms of Service">
      <p>
        This page is a starting-point placeholder — replace it with Tech Branch&apos;s actual terms of service
        before going live.
      </p>
      <h2>Use of the system</h2>
      <p>
        This system is intended for use by authorized Tech Branch staff to manage phone refurbishment inventory,
        purchasing, repairs, quality control, and sales. Accounts are for individual staff use and shouldn&apos;t
        be shared.
      </p>
      <h2>Account responsibility</h2>
      <p>
        You&apos;re responsible for keeping your login credentials confidential and for activity that occurs under
        your account.
      </p>
      <h2>Changes</h2>
      <p>These terms may be updated from time to time as the business and system evolve.</p>
    </LegalPageShell>
  )
}
