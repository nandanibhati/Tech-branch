import logo from "@/assets/tech-branch-logo.jpeg"

export function LoadingScreen({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background">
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

export function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <img
        src={logo.src}
        alt="Tech Branch"
        style={{ objectPosition: "50% 15%" }}
        className="size-16 rounded-2xl object-cover opacity-60 shadow-medium"
      />
      <div className="text-sm text-danger-600">Couldn't reach the server: {message}</div>
    </div>
  )
}
