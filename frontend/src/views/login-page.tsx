"use client"

import { type FormEvent, useState } from "react"
import {
  BarChart3,
  ClipboardCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Settings2,
  ShieldCheck,
} from "lucide-react"

import logo from "@/assets/tech-branch-logo.jpeg"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const FEATURES = [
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

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.6 6 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.6 15.6 18.9 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.6 6 29.6 4 24 4c-7.4 0-13.8 4.2-17 10.3z" />
      <path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.9 14.3-5l-6.6-5.6C29.6 34.9 26.9 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.6 5.6C41.5 36.6 44 30.9 44 24c0-1.3-.1-2.7-.4-3.5z" />
    </svg>
  )
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 21 21" className="size-[18px]" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  )
}

export function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  // UI only — not wired up to real authentication yet.
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <div className="relative hidden flex-col overflow-hidden bg-gradient-to-br from-brand-50 via-brand-50 to-white px-12 py-10 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: "radial-gradient(var(--color-brand-300) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
            maskImage: "linear-gradient(to bottom, black, transparent 55%)",
          }}
        />
        <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 size-96 rounded-full bg-accent-blue-50 blur-3xl" />

        <div className="relative z-10 flex items-center gap-2.5">
          <img
            src={logo.src}
            alt="Tech Branch"
            style={{ objectPosition: "50% 15%" }}
            className="size-12 shrink-0 rounded-xl object-cover shadow-medium"
          />
          <div>
            <div className="text-lg font-bold tracking-tight text-surface-900">
              TECH <span className="text-brand-600">BRANCH</span>
            </div>
            <div className="text-[11px] text-surface-500">Phone Refurbishment System</div>
          </div>
        </div>

        <div className="relative z-10 mt-16 max-w-md">
          <h1 className="text-4xl leading-tight font-bold tracking-tight text-surface-900">
            Smart Refurbishment.
            <br />
            <span className="text-brand-600">Better Business.</span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-surface-600">
            Complete lifecycle management for phone refurbishment businesses in one intelligent
            platform.
          </p>
          <div className="mt-5 h-1 w-10 rounded-full bg-brand-500" />

          <div className="mt-8 flex flex-col gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex items-start gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100">
                  <f.icon className="size-[18px] text-brand-700" />
                </div>
                <div>
                  <div className="text-[15px] font-semibold text-surface-900">{f.title}</div>
                  <div className="mt-0.5 text-sm text-surface-500">{f.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-auto flex items-end justify-between pt-10">
          <div className="flex h-40 w-full max-w-[280px] items-end justify-center gap-3">
            {["bg-brand-700", "bg-brand-400", "bg-surface-700"].map((tone, i) => (
              <div
                key={tone}
                className={`w-14 rounded-2xl shadow-elevated ${tone}`}
                style={{ height: `${86 + (i === 1 ? 20 : 0)}px` }}
              />
            ))}
          </div>
        </div>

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
      </div>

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

            <Button type="submit" size="lg" className="mt-1 h-11 w-full text-[15px]">
              Sign In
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
        </div>
      </div>
    </div>
  )
}
