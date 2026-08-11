export type UserRole = "admin" | "employee"

export interface AuthUser {
  id: string
  fullName: string
  email: string
  phone?: string
  role: UserRole
  createdAt: string
  updatedAt: string
}
