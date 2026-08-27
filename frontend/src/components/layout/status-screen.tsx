import logo from "@/assets/tech-branch-logo.jpeg"

export function LoadingScreen({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-background">
      <img
        src={logo.src}
        alt="Tech Branch"
        style={{ objectPosition: "50% 15%" }}
        className="size-16 animate-pulse rounded-2xl object-cover shadow-medium"
      />
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  )
}

export function ErrorScreen({ message, onLogout }: { message: string; onLogout?: () => void }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <img
        src={logo.src}
        alt="Tech Branch"
        style={{ objectPosition: "50% 15%" }}
        className="size-16 rounded-2xl object-cover opacity-60 shadow-medium"
      />
      <div className="text-sm text-danger-600">Couldn't reach the server: {message}</div>
      {onLogout && (
        // A stale session (e.g. a role changed by an admin, but this browser is still
        // holding the token issued before that change) can land here with no other way
        // out — nothing else on this screen can navigate anywhere. Logging out and back
        // in issues a fresh token, which is also the actual fix for that specific case.
        <button
          type="button"
          onClick={onLogout}
          className="text-sm font-medium text-brand-600 underline underline-offset-2 hover:text-brand-700"
        >
          Log out and try again
        </button>
      )}
    </div>
  )
}
