"use client"

import { type FormEvent, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { CheckCircle2, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react"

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

export function ResetPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.")
      return
    }
    setSubmitting(true)
    try {
      await authApi.resetPasswordWithToken(token, password)
      setDone(true)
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
          {done ? (
            <div className="flex flex-col items-center text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-success-50">
                <CheckCircle2 className="size-7 text-success-600" />
              </div>
              <h2 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">Password reset</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Your password has been changed — you can now log in with it.
              </p>
              <Button size="lg" className="mt-6 h-11 w-full text-[15px]" onClick={() => router.push("/login")}>
                Go to Log In
              </Button>
            </div>
          ) : !token ? (
            <div className="flex flex-col items-center text-center">
              <h2 className="text-2xl font-bold tracking-tight text-surface-900">Invalid link</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                This reset link is missing its token — copy the full link from your email, or
                request a new one.
              </p>
              <Link href="/forgot-password" className="mt-6 text-sm font-medium text-brand-600 hover:text-brand-700">
                Request a new link
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center text-center">
                <div className="flex size-16 items-center justify-center rounded-full bg-brand-50">
                  <ShieldCheck className="size-7 text-brand-600" />
                </div>
                <h2 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">Set a new password</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">Choose a new password for your account.</p>
              </div>

              <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="password">New Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 pr-10 pl-9"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-11 pl-9"
                      required
                    />
                  </div>
                </div>

                {error && <p className="text-sm text-danger-600">{error}</p>}

                <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={submitting}>
                  {submitting ? "Resetting…" : "Reset Password"}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
