export type UserRole = "admin" | "employee" | "wholesaler"

export interface AuthUser {
  id: string
  fullName: string
  email: string
  phone?: string
  role: UserRole
  status: "active" | "pending"
  createdAt: string
  updatedAt: string
}
