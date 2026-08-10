# Tech Branch frontend

Next.js (App Router) frontend for the Tech Branch phone refurbishment system. All pages are Client Components — data comes from the backend API (`src/lib/api.ts`) via Context stores in `src/lib`, there's no server-side data fetching.

## Development

```bash
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` in `.env` (see `.env.example`) if the backend isn't running at `http://localhost:8080`.

## Structure

- `src/app` — route files (App Router). Each `page.tsx` is a thin wrapper around a component in `src/views`.
- `src/views` — the actual page components (kept out of `src/app` because Next.js treats a top-level `pages/` directory specially).
- `src/components`, `src/lib`, `src/types` — shared UI, Context stores/utilities, and types.
- `src/app-providers.tsx` — wraps every route in the app's Context providers and the app shell (sidebar/topbar).
