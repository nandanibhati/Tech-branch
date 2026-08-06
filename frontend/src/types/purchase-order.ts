export type PurchaseOrderStatus = "pending" | "in_transit" | "received" | "cancelled"

export interface PurchaseOrder {
  id: string
  poNumber: string
  supplier: string
  status: PurchaseOrderStatus
  orderDate: string
  expectedDate?: string
  receivedDate?: string
  expectedQuantity: number
  expectedCost: number
  notes?: string
}

export const PURCHASE_ORDER_STATUS_META: Record<
  PurchaseOrderStatus,
  { label: string; tone: "neutral" | "info" | "warning" | "success" | "danger" | "brand" }
> = {
  pending: { label: "Pending", tone: "warning" },
  in_transit: { label: "In Transit", tone: "info" },
  received: { label: "Received", tone: "success" },
  cancelled: { label: "Cancelled", tone: "danger" },
}
