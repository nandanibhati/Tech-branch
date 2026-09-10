"use client"

import { type FormEvent, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BarChart3, CheckCircle2, Eye, EyeOff, History, Lock, Mail, Phone, ShieldCheck, User, UserPlus } from "lucide-react"

import { AuthBrandPanel, type AuthFeature } from "@/components/auth/auth-brand-panel"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "@/lib/auth-store"

const FEATURES: AuthFeature[] = [
  {
    icon: ShieldCheck,
    title: "Secure & Reliable",
    description: "Enterprise grade security to keep your data safe.",
  },
  {
    icon: BarChart3,
    title: "All-in-One Platform",
    description: "Inventory, repairs, QC, sales and integrations in one place.",
  },
  {
    icon: History,
    title: "Built for Efficiency",
    description: "Automate workflows and save valuable time every day.",
  },
]

export function SignupPage() {
  const router = useRouter()
  const { user, status, signup } = useAuth()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [role, setRole] = useState<"employee" | "wholesaler">("employee")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [agreed, setAgreed] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [pendingMessage, setPendingMessage] = useState<string | null>(null)

  useEffect(() => {
    if (status === "ready" && user) router.replace("/")
  }, [status, user, router])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError("Passwords don't match.")
      return
    }
    if (!agreed) {
      setError("You need to agree to the Terms of Service and Privacy Policy.")
      return
    }

    setSubmitting(true)
    try {
      const result = await signup({ fullName, email, password, phone: phone.trim() || undefined, role })
      if (result.pending) {
        setPendingMessage(result.message ?? "Your account is awaiting admin approval.")
        setSubmitting(false)
        return
      }
      router.push("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create your account.")
      setSubmitting(false)
    }
  }

  if (pendingMessage) {
    return (
      <div className="flex min-h-dvh flex-col">
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
          <AuthBrandPanel
            headline={["Smart Refurbishment.", "Better Business."]}
            description="Manage every device through its entire lifecycle with speed, accuracy and intelligence."
            features={FEATURES}
          />
          <div className="flex items-center justify-center bg-surface-50 px-6 py-10">
            <div className="w-full max-w-md rounded-3xl bg-card p-8 text-center shadow-elevated sm:p-10">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-success-50">
                <CheckCircle2 className="size-7 text-success-600" />
              </div>
              <h2 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">Account Requested</h2>
              <p className="mt-2 text-sm text-muted-foreground">{pendingMessage}</p>
              <Link href="/login" className="mt-6 inline-block font-medium text-brand-600 hover:text-brand-700">
                Back to sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
        <AuthBrandPanel
          headline={["Smart Refurbishment.", "Better Business."]}
          description="Manage every device through its entire lifecycle with speed, accuracy and intelligence."
          features={FEATURES}
        />

        <div className="flex items-center justify-center bg-surface-50 px-6 py-10">
          <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-elevated sm:p-10">
            <div className="flex flex-col items-center text-center">
              <div className="relative flex size-16 items-center justify-center rounded-full bg-brand-50">
                <UserPlus className="size-7 text-brand-600" />
              </div>
              <h2 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">
                Create Your <span className="text-brand-600">Account</span>
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Sign up to access your Tech Branch dashboard
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="fullName">Full Name</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                  <Input
                    id="fullName"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-11 pl-9"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="workEmail">Work Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                  <Input
                    id="workEmail"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your work email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 pl-9"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="phone">
                  Phone Number <span className="font-normal text-muted-foreground">(Optional)</span>
                </Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                  <Input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Enter your phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 pl-9"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="signupRole">I am signing up as</Label>
                <Select value={role} onValueChange={(v) => setRole(v as "employee" | "wholesaler")}>
                  <SelectTrigger id="signupRole" className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="employee">Team Member</SelectItem>
                    <SelectItem value="wholesaler">Wholesaler</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-surface-400" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 pr-10 pl-9"
                    minLength={8}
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
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 pr-10 pl-9"
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2 text-sm text-surface-600">
                <Checkbox
                  checked={agreed}
                  onCheckedChange={(v) => setAgreed(v === true)}
                  className="mt-0.5"
                />
                <span>
                  I agree to the{" "}
                  <Link href="/terms" target="_blank" className="font-medium text-brand-600 hover:text-brand-700">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" target="_blank" className="font-medium text-brand-600 hover:text-brand-700">
                    Privacy Policy
                  </Link>
                </span>
              </label>

              {error && <p className="text-sm text-danger-600">{error}</p>}

              <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]" disabled={submitting}>
                {submitting ? "Creating account…" : "Create Account"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 bg-surface-50 py-6 lg:bg-transparent">
        <div className="flex items-center gap-2 text-xs font-medium text-brand-700">
          <ShieldCheck className="size-3.5" />
          Your data is 100% secure and encrypted
        </div>
        <span className="text-xs text-surface-500">
          &copy; {new Date().getFullYear()} Tech Branch. All rights reserved.
        </span>
      </div>
    </div>
  )
}
