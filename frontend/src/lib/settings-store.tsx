import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { settingsApi } from "@/lib/api"
import type { Settings } from "@/types/settings"

const DEFAULT_SETTINGS: Settings = {
  companyName: "Tech Branch",
  currency: "GBP",
  dateFormat: "DD/MM/YYYY",
  defaultWarranty: "Out of Warranty",
  lowStockThreshold: 3,
  dataWipeDeadlineDays: 3,
  notifyLowStock: true,
  notifyQcFailures: true,
  notifyIcloudLocked: true,
  notifyDwfOverdue: true,
  technicians: ["Adam Kowalski", "Callum Reed", "Priya Shah", "Dan Whitfield"],
  suppliers: [
    "CellXchange Wholesale Ltd",
    "Mobile Traders UK Ltd",
    "Recommerce Partners Ltd",
    "PhoneCycle Bulk Imports",
    "Nationwide Handset Auctions",
  ],
  soldToChannels: ["eBay", "Back Market", "Facebook Marketplace", "Trade Shopkeeper", "Private Customer"],
  templateCategories: ["General", "Customer Reply", "Refund", "Listing"],
  employeeRoles: ["Technician", "Sales", "Warehouse", "Admin"],
  taskCategories: ["General", "Reminders", "Deadlines", "eBay", "Other"],
  qcChecklistLabels: [
    "Powers on & boots to home screen",
    "Screen / digitiser fully functional",
    "Battery health above 80%",
    "Cameras (front & rear) functional",
    "Speaker, mic & earpiece functional",
    "Charging port & wireless charging test",
    "Buttons & biometrics (Face/Touch ID)",
    "iCloud / Google account fully removed",
    "Factory reset & data wipe confirmed",
    "Cosmetic grading matches listing",
  ],
  hiddenStatuses: [],
  statusLabels: {},
  hiddenGrades: [],
  hiddenDataWipeStatuses: [],
  hiddenWarrantyStatuses: [],
}

interface SettingsStoreValue {
  settings: Settings
  loaded: boolean
  updateSettings: (patch: Partial<Settings>) => Promise<Settings>
}

const SettingsStoreContext = createContext<SettingsStoreValue | null>(null)

// Unlike the other resource stores, settings aren't required for the rest of the app to
// render — so this loads in the background against sensible defaults rather than blocking
// the whole tree with a loading/error screen.
export function SettingsStoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    settingsApi
      .get()
      // Merge over defaults, not replace — a document saved before a settings field
      // existed won't have it, and Mongoose doesn't backfill schema defaults onto
      // already-stored documents.
      .then((data) => setSettings({ ...DEFAULT_SETTINGS, ...data }))
      .catch(() => {})
      .finally(() => setLoaded(true))
  }, [])

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    const updated = await settingsApi.update(patch)
    const merged = { ...DEFAULT_SETTINGS, ...updated }
    setSettings(merged)
    return merged
  }, [])

  const value = useMemo(() => ({ settings, loaded, updateSettings }), [settings, loaded, updateSettings])

  return <SettingsStoreContext.Provider value={value}>{children}</SettingsStoreContext.Provider>
}

export function useSettingsStore() {
  const ctx = useContext(SettingsStoreContext)
  if (!ctx) throw new Error("useSettingsStore must be used within a SettingsStoreProvider")
  return ctx
}
