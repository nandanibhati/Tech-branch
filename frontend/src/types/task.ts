export type TaskStatus = "Pending" | "In Progress" | "Done"
export type TaskPriority = "Low" | "Medium" | "High"
export type TaskCategory = "General" | "Reminders" | "Deadlines" | "eBay" | "Other"

export const TASK_CATEGORIES: TaskCategory[] = ["General", "Reminders", "Deadlines", "eBay", "Other"]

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
  category: TaskCategory
  responseNote?: string
  createdAt?: string
}
