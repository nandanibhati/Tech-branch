export type Currency = "GBP" | "USD" | "EUR"

export type DateFormat = "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD"

export interface Settings {
  companyName: string
  supportEmail?: string
  supportPhone?: string
  address?: string

  currency: Currency
  dateFormat: DateFormat
  defaultWarranty: "In Warranty" | "Out of Warranty"
  lowStockThreshold: number
  dataWipeDeadlineDays: number

  notifyLowStock: boolean
  notifyQcFailures: boolean
  notifyIcloudLocked: boolean
  notifyDwfOverdue: boolean

  technicians: string[]
  suppliers: string[]
  soldToChannels: string[]
  templateCategories: string[]
  qcChecklistLabels: string[]
  employeeRoles: string[]
  taskCategories: string[]

  // Status/Grade/Data Wipe/Warranty keys are fixed (other logic matches them by exact
  // value) — only visibility and, for Status, the display label are client-editable.
  hiddenStatuses: string[]
  statusLabels: Record<string, string>
  hiddenGrades: string[]
  hiddenDataWipeStatuses: string[]
  hiddenWarrantyStatuses: string[]
}

export const CURRENCIES: Currency[] = ["GBP", "USD", "EUR"]
export const DATE_FORMATS: DateFormat[] = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]
