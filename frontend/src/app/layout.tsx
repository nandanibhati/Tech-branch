import type { Metadata, Viewport } from "next"

import "@fontsource/inter/400.css"
import "@fontsource/inter/500.css"
import "@fontsource/inter/600.css"
import "@fontsource/inter/700.css"
import "./globals.css"

import { ThemeProvider } from "@/components/theme-provider"
import { ServiceWorkerRegister } from "@/components/service-worker-register"
import { AuthStoreProvider } from "@/lib/auth-store"

export const metadata: Metadata = {
  title: "Tech Branch",
  icons: {
    icon: "/favicon.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tech Branch",
  },
}

export const viewport: Viewport = {
  themeColor: "#6b9260",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ServiceWorkerRegister />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AuthStoreProvider>{children}</AuthStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
