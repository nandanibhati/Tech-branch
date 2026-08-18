export type TaskStatus = "Pending" | "In Progress" | "Done"

export interface Task {
  id: string
  title: string
  description?: string
  assignedToId: string
  assignedToName: string
  assignedByName: string
  dueDate?: string
  status: TaskStatus
  createdAt?: string
}
