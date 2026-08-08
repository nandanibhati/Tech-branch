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

  notifyLowStock: boolean
  notifyQcFailures: boolean
  notifyIcloudLocked: boolean

  technicians: string[]
  suppliers: string[]
  soldToChannels: string[]
  templateCategories: string[]
  qcChecklistLabels: string[]
}

export const CURRENCIES: Currency[] = ["GBP", "USD", "EUR"]
export const DATE_FORMATS: DateFormat[] = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]
