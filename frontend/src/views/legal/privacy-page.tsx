import { LegalPageShell } from "@/views/legal/legal-page-shell"

export function PrivacyPage() {
  return (
    <LegalPageShell title="Privacy Policy">
      <p>
        This page is a starting-point placeholder — replace it with Tech Branch&apos;s actual privacy policy before
        going live with real customers or a public sign-up flow.
      </p>
      <h2>What we store</h2>
      <p>
        Account holders&apos; full name, email address, and phone number (if provided), plus a securely hashed
        password — we never store passwords in plain text. Operational data entered into the system (device
        inventory, orders, purchase orders, parts, and templates) is stored to run the business, not shared with
        third parties.
      </p>
      <h2>How it&apos;s used</h2>
      <p>
        Your account details are used solely to authenticate you and control access to the system based on your
        role (Admin or Employee).
      </p>
      <h2>Contact</h2>
      <p>Questions about this policy can be directed to your Tech Branch administrator.</p>
    </LegalPageShell>
  )
}
