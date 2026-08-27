import { NextResponse, type NextRequest } from "next/server"

// Hardcoded flag rather than an env var — flipping this and pushing is enough to take the
// whole site down for maintenance, no Vercel dashboard/env access needed. Flip back to
// false (and push) to bring it back up.
const MAINTENANCE_MODE = false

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

export function middleware(_request: NextRequest) {
  if (!MAINTENANCE_MODE) return NextResponse.next()
  return new NextResponse(MAINTENANCE_HTML, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8", "retry-after": "3600" },
  })
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
