export const TEMPLATE_CATEGORIES = ["General", "Customer Reply", "Refund", "Listing"] as const

export interface Template {
  id: string
  title: string
  content: string
  category: string
  createdBy?: string
  createdAt?: string
}
