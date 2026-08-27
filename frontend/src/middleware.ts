import { NextResponse, type NextRequest } from "next/server"

// Backed by a DB flag (toggled from the hidden master-control page, MASTER_KEY-gated) rather
// than a hardcoded constant — flipping it no longer needs a code push + rebuild. Checked on
// every request; fails open (site stays up) if the check itself errors or times out, since a
// backend hiccup shouldn't take the whole frontend down as a side effect. Short timeout since
// this call is on the request's critical path.
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"

const MAINTENANCE_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Tech Branch — Maintenance</title>
<style>
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
    font-family: system-ui, -apple-system, sans-serif; background: #f8f8fb; color: #1c1a2b;
    text-align: center; padding: 24px; }
  .box { max-width: 420px; }
  h1 { font-size: 1.4rem; margin: 0 0 8px; }
  p { color: #6a6880; line-height: 1.5; margin: 0; }
</style>
</head>
<body>
  <div class="box">
    <h1>We&rsquo;ll be right back</h1>
    <p>Tech Branch is undergoing scheduled maintenance. Please check back shortly.</p>
  </div>
</body>
</html>`

async function isMaintenanceMode(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/system/maintenance`, { signal: AbortSignal.timeout(2000) })
    if (!res.ok) return false
    const data = await res.json()
    return Boolean(data.enabled)
  } catch {
    return false
  }
}

export async function middleware(_request: NextRequest) {
  if (await isMaintenanceMode()) {
    return new NextResponse(MAINTENANCE_HTML, {
      status: 503,
      headers: { "content-type": "text/html; charset=utf-8", "retry-after": "3600" },
    })
  }
  return NextResponse.next()
}

export const config = {
  // The hidden master-control page must stay reachable during maintenance — it's the only
  // place maintenance mode can be turned back off.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sys-9f3k7x-2026).*)"],
}
