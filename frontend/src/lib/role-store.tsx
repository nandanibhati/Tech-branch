import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

export type Role = "admin" | "employee"

const ROLE_STORAGE_KEY = "techbranch:role"

interface RoleStoreValue {
  role: Role
  setRole: (role: Role) => void
}

const RoleStoreContext = createContext<RoleStoreValue | null>(null)

function readStoredRole(): Role {
  return localStorage.getItem(ROLE_STORAGE_KEY) === "employee" ? "employee" : "admin"
}

// Stopgap until real login exists — same pattern as "Entered By" elsewhere in the app.
// Once accounts land, this should be replaced by the logged-in user's actual role.
export function RoleStoreProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>(readStoredRole)

  useEffect(() => {
    localStorage.setItem(ROLE_STORAGE_KEY, role)
  }, [role])

  return <RoleStoreContext.Provider value={{ role, setRole: setRoleState }}>{children}</RoleStoreContext.Provider>
}

export function useRole() {
  const ctx = useContext(RoleStoreContext)
  if (!ctx) throw new Error("useRole must be used within a RoleStoreProvider")
  return ctx
}
