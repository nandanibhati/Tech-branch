"use client"

import { type FormEvent, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Mail, MailCheck, ShieldCheck } from "lucide-react"

import { AuthBrandPanel, type AuthFeature } from "@/components/auth/auth-brand-panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authApi } from "@/lib/api"

const FEATURES: AuthFeature[] = [
  {
    icon: ShieldCheck,
    title: "Track Every Device",
    description: "Track devices from purchase to sale with IMEI level accuracy.",
  },
]

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await authApi.forgotPassword(email)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong — please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <AuthBrandPanel
        headline={["Smart Refurbishment.", "Better Business."]}
        description="Complete lifecycle management for phone refurbishment businesses in one intelligent platform."
        features={FEATURES}
      />

      <div className="flex items-center justify-center bg-surface-50 px-6 py-10">
        <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-elevated sm:p-10">
          {sent ? (
            <div className="flex flex-col items-center text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-brand-50">
                <MailCheck className="size-7 text-brand-600" />
              </div>
              <h2 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">Check your email</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                If <span className="font-medium text-surface-700">{email}</span> is registered, a
                password reset link is on its way — it&apos;ll expire in 30 minutes.
              </p>
              <Link href="/login" className="mt-6 text-sm font-medium text-brand-600 hover:text-brand-700">
                Back to Log In
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center text-center">
                <div className="flex size-16 items-center justify-center rounded-full bg-brand-50">
                  <ShieldCheck className="size-7 text-brand-600" />
                </div>
                <h2 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">Forgot your password?</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Enter your email and we&apos;ll send you a link to reset it.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11 pl-9"
                      required
                    />
                  </div>
                </div>

                {error && <p className="text-sm text-danger-600">{error}</p>}

                <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={submitting}>
                  {submitting ? "Sending…" : "Send Reset Link"}
                </Button>
              </form>

              <Link
                href="/login"
                className="mt-6 flex items-center justify-center gap-1.5 text-sm font-medium text-surface-600 hover:text-surface-800"
              >
                <ArrowLeft className="size-3.5" /> Back to Log In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
