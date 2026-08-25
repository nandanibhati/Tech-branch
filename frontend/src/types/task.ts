export type TaskStatus = "Pending" | "In Progress" | "Done"
export type TaskPriority = "Low" | "Medium" | "High"
// Not a fixed union — the list of categories is managed as CMS content in Settings
// (settings.taskCategories), same as SoldToChannel/template categories.
export type TaskCategory = string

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
