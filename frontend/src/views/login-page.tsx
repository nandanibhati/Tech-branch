"use client"

import { type FormEvent, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BarChart3, ClipboardCheck, Eye, EyeOff, Lock, Mail, Settings2, ShieldCheck } from "lucide-react"

import { AuthBrandPanel, type AuthFeature } from "@/components/auth/auth-brand-panel"
import { GoogleIcon, MicrosoftIcon } from "@/components/auth/brand-icons"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth-store"

const FEATURES: AuthFeature[] = [
  {
    icon: ClipboardCheck,
    title: "Track Every Device",
    description: "Track devices from purchase to sale with IMEI level accuracy.",
  },
  {
    icon: Settings2,
    title: "Streamline Operations",
    description: "Grading, repair, QC and sales in one integrated system.",
  },
  {
    icon: BarChart3,
    title: "Maximize Profit",
    description: "Real-time analytics to help you make better decisions.",
  },
]

function Footer() {
  return (
    <div className="relative z-10 mt-6 flex items-center justify-between text-xs text-surface-500">
      <span>&copy; {new Date().getFullYear()} Tech Branch. All rights reserved.</span>
      <div className="flex items-center gap-3">
        <span className="cursor-default hover:text-surface-700">Privacy Policy</span>
        <span>&middot;</span>
        <span className="cursor-default hover:text-surface-700">Terms of Service</span>
        <span>&middot;</span>
        <span className="cursor-default hover:text-surface-700">Support</span>
      </div>
    </div>
  )
}

export function LoginPage() {
  const router = useRouter()
  const { user, status, login } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Already signed in (e.g. opened /login from a bookmark) — skip straight to the app.
  useEffect(() => {
    if (status === "ready" && user) router.replace("/")
  }, [status, user, router])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(email, password)
      router.push("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.")
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <AuthBrandPanel
        headline={["Smart Refurbishment.", "Better Business."]}
        description="Complete lifecycle management for phone refurbishment businesses in one intelligent platform."
        features={FEATURES}
        footer={<Footer />}
      />

      <div className="flex items-center justify-center bg-surface-50 px-6 py-10">
        <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-elevated sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex size-16 items-center justify-center rounded-full bg-brand-50">
              <ShieldCheck className="size-7 text-brand-600" />
            </div>
            <h2 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">
              Welcome Back! 👋
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Sign in to continue to Tech Branch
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

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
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

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-surface-600">
                <Checkbox checked={rememberMe} onCheckedChange={(v) => setRememberMe(v === true)} />
                Remember me
              </label>
              <span className="cursor-default text-sm font-medium text-brand-600 hover:text-brand-700">
                Forgot Password?
              </span>
            </div>

            {error && <p className="text-sm text-danger-600">{error}</p>}

            <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign In"}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-surface-200" />
            <span className="text-xs text-surface-400">or continue with</span>
            <div className="h-px flex-1 bg-surface-200" />
          </div>

          <div className="flex flex-col gap-3">
            <Button variant="secondary" className="h-11 w-full justify-center gap-2.5 text-[13.5px] font-semibold">
              <GoogleIcon />
              Sign in with Google
            </Button>
            <Button variant="secondary" className="h-11 w-full justify-center gap-2.5 text-[13.5px] font-semibold">
              <MicrosoftIcon />
              Sign in with Microsoft
            </Button>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-xs font-medium text-brand-700">
            <ShieldCheck className="size-3.5" />
            Your data is 100% secure and encrypted
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-medium text-brand-600 hover:text-brand-700">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
