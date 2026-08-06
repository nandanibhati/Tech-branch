export interface PartUsageLogEntry {
  id: string
  date: string
  quantity: number
  deviceRef?: string
  note?: string
}

export interface Part {
  id: string
  name: string
  sku?: string
  category?: string
  quantityInStock: number
  reorderLevel: number
  unitCost: number
  supplier?: string
  notes?: string
  usageLog: PartUsageLogEntry[]
}
