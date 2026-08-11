"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export function LegalPageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-50 px-6 py-12">
      <div className="mx-auto max-w-2xl rounded-3xl bg-card p-8 shadow-elevated sm:p-10">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700">
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-surface-900">{title}</h1>
        <div className="prose prose-sm mt-4 max-w-none text-surface-600 [&>h2]:mt-6 [&>h2]:mb-2 [&>h2]:text-base [&>h2]:font-semibold [&>h2]:text-surface-800 [&>p]:leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  )
}
