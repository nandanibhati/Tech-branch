export type OrderStatus =
  | "Pending"
  | "Hold"
  | "Expecting"
  | "Shipped"
  | "Delivered"
  | "Returned"
  | "Cancelled"
  | "Partial Refund"

export const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Hold",
  "Expecting",
  "Shipped",
  "Delivered",
  "Returned",
  "Cancelled",
  "Partial Refund",
]

// Statuses that don't represent real, counted revenue — shared between the Sales & Orders
// page's own totals and anywhere else (dashboard chart, reports) that sums order revenue,
// so "what counts as a real sale" can't drift between those views.
export const REVENUE_EXCLUDED_STATUSES: OrderStatus[] = ["Hold", "Cancelled", "Returned"]

export const ORDER_STATUS_TONE: Record<OrderStatus, "neutral" | "info" | "warning" | "success" | "danger" | "brand"> = {
  Pending: "warning",
  Hold: "warning",
  Expecting: "info",
  Shipped: "info",
  Delivered: "success",
  Returned: "brand",
  Cancelled: "danger",
  "Partial Refund": "brand",
}

export interface Order {
  id: string
  site: string
  orderId: string
  sku?: string
  product?: string
  date?: string

  quantity: number
  costPrice: number
  sellingPrice: number
  ebayFee: number
  adFee: number
  deliveryCost: number
  revenue: number
  profit: number
  margin: number

  status: OrderStatus
  courierScanned: "Yes" | "No"
  trackingNo?: string
  notes?: string
  employeeName?: string
}
