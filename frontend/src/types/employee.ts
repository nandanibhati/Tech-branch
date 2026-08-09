export interface Employee {
  id: string
  name: string
  role: string
  email?: string
  phone?: string
  status: "Active" | "Inactive"
  dateJoined?: string
  notes?: string
  createdAt?: string
  updatedAt?: string
}
