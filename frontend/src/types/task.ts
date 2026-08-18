export type TaskStatus = "Pending" | "In Progress" | "Done"
export type TaskPriority = "Low" | "Medium" | "High"

export interface Task {
  id: string
  title: string
  description?: string
  assignedToId: string
  assignedToName: string
  assignedByName: string
  dueDate?: string
  status: TaskStatus
  priority: TaskPriority
  createdAt?: string
}
