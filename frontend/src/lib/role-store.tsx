import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"

export type Role = "admin" | "employee"

const ROLE_STORAGE_KEY = "techbranch:role"

interface RoleStoreValue {
  role: Role
  setRole: (role: Role) => void
}

const RoleStoreContext = createContext<RoleStoreValue | null>(null)

function readStoredRole(): Role {
  if (typeof window === "undefined") return "admin"
  return localStorage.getItem(ROLE_STORAGE_KEY) === "employee" ? "employee" : "admin"
}

// Stopgap until real login exists — same pattern as "Entered By" elsewhere in the app.
// Once accounts land, this should be replaced by the logged-in user's actual role.
export function RoleStoreProvider({ children }: { children: ReactNode }) {
  // Next.js server-renders this Client Component on first load, where localStorage
  // doesn't exist — start from the same default on server and client, then sync the
  // real stored value in an effect (client-only) to avoid a hydration mismatch.
  const [role, setRoleState] = useState<Role>("admin")

  useEffect(() => {
    setRoleState(readStoredRole())
  }, [])

  // Persisting here (rather than in a `useEffect` keyed on `role`) is deliberate: an
  // effect would also fire from the mount sync above, and — since effects in the same
  // commit close over that render's `role`, not the just-set value — it would write the
  // stale "admin" default back over the real stored role, undone only by the next
  // render's effect. React's Strict Mode double-invokes effects on mount in dev, which
  // let that race actually corrupt the stored value instead of self-correcting.
  const setRole = useCallback((next: Role) => {
    setRoleState(next)
    localStorage.setItem(ROLE_STORAGE_KEY, next)
  }, [])

  return <RoleStoreContext.Provider value={{ role, setRole }}>{children}</RoleStoreContext.Provider>
}

export function useRole() {
  const ctx = useContext(RoleStoreContext)
  if (!ctx) throw new Error("useRole must be used within a RoleStoreProvider")
  return ctx
}
