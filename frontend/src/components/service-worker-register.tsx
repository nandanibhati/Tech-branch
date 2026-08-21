"use client"

import { useEffect } from "react"

// Registers the (deliberately no-op) service worker — needed for reliable "Add to Home
// Screen" support on some browsers. See public/sw.js for why it never caches anything.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {})
    }
  }, [])

  return null
}
