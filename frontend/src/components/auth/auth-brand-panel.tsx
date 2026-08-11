import type { ReactNode } from "react"

import logo from "@/assets/tech-branch-logo.jpeg"

export interface AuthFeature {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}

export function AuthBrandPanel({
  headline,
  description,
  features,
  footer,
}: {
  headline: [string, string]
  description: string
  features: AuthFeature[]
  footer?: ReactNode
}) {
  return (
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
          {headline[0]}
          <br />
          <span className="text-brand-600">{headline[1]}</span>
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-surface-600">{description}</p>
        <div className="mt-5 h-1 w-10 rounded-full bg-brand-500" />

        <div className="mt-8 flex flex-col gap-5">
          {features.map((f) => (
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

      {footer}
    </div>
  )
}
