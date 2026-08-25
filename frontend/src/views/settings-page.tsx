"use client"

import { type FormEvent, useEffect, useState } from "react"
import { Lock, Save, UserCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toast, type ToastState } from "@/components/ui/toast"
import { EditableList } from "@/components/settings/editable-list"
import { OptionVisibilityList } from "@/components/settings/option-visibility-list"
import { useSettingsStore } from "@/lib/settings-store"
import { DEVICE_STATUS_META } from "@/types/device"
import { CURRENCIES, DATE_FORMATS, type Settings } from "@/types/settings"

const STATUS_OPTIONS = Object.entries(DEVICE_STATUS_META).map(([value, meta]) => ({
  value,
  defaultLabel: meta.label,
}))
const GRADE_OPTIONS = ["A", "B", "C", "D", "E"].map((g) => ({ value: g, defaultLabel: `Grade ${g}` }))
const DATA_WIPE_OPTIONS = [
  { value: "DWP", defaultLabel: "DWP" },
  { value: "DWF", defaultLabel: "DWF" },
]
const WARRANTY_OPTIONS = [
  { value: "In Warranty", defaultLabel: "In Warranty" },
  { value: "Out of Warranty", defaultLabel: "Out of Warranty" },
]

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-surface-200 bg-card p-5 shadow-soft">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-surface-900">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-surface-800">{label}</div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

export function SettingsPage() {
  const { settings, updateSettings } = useSettingsStore()
  const [form, setForm] = useState<Settings>(settings)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const notify = (message: string, variant: ToastState["variant"] = "success") =>
    setToast({ id: Date.now(), message, variant })

  useEffect(() => setForm(settings), [settings])

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await updateSettings(form)
      notify("Settings saved.")
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save settings.", "info")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-surface-900">Settings</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Business profile, preferences, alerts, and the dropdown options used across the app.
            </p>
          </div>
          <Button type="submit" disabled={submitting}>
            <Save className="size-4" /> {submitting ? "Saving…" : "Save Changes"}
          </Button>
        </div>

        <Tabs defaultValue="general">
          <TabsList>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="lists">Dropdowns & Lists</TabsTrigger>
            <TabsTrigger value="filters">Status & Filters</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="mt-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <SettingsSection title="Business Profile" description="Shown on exports and customer-facing templates.">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input id="companyName" value={form.companyName} onChange={(e) => set("companyName", e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="supportEmail">Support Email</Label>
                  <Input
                    id="supportEmail"
                    type="email"
                    value={form.supportEmail ?? ""}
                    onChange={(e) => set("supportEmail", e.target.value)}
                    placeholder="support@techbranch.co.uk"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="supportPhone">Support Phone</Label>
                  <Input
                    id="supportPhone"
                    value={form.supportPhone ?? ""}
                    onChange={(e) => set("supportPhone", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} />
                </div>
              </SettingsSection>

              <SettingsSection title="Preferences" description="Defaults used across stock, purchase, and reports.">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="currency">Currency</Label>
                  <Select value={form.currency} onValueChange={(v) => set("currency", v as Settings["currency"])}>
                    <SelectTrigger id="currency" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Select value={form.dateFormat} onValueChange={(v) => set("dateFormat", v as Settings["dateFormat"])}>
                    <SelectTrigger id="dateFormat" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DATE_FORMATS.map((f) => (
                        <SelectItem key={f} value={f}>{f}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="defaultWarranty">Default Warranty Status</Label>
                  <Select
                    value={form.defaultWarranty}
                    onValueChange={(v) => set("defaultWarranty", v as Settings["defaultWarranty"])}
                  >
                    <SelectTrigger id="defaultWarranty" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="In Warranty">In Warranty</SelectItem>
                      <SelectItem value="Out of Warranty">Out of Warranty</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="lowStockThreshold">Low Stock Threshold</Label>
                  <Input
                    id="lowStockThreshold"
                    type="number"
                    min={0}
                    value={form.lowStockThreshold}
                    onChange={(e) => set("lowStockThreshold", Number(e.target.value) || 0)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Models at or below this stock count show up as Critical/Low on the dashboard.
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="dataWipeDeadlineDays">Data Wipe Deadline (days)</Label>
                  <Input
                    id="dataWipeDeadlineDays"
                    type="number"
                    min={1}
                    value={form.dataWipeDeadlineDays}
                    onChange={(e) => set("dataWipeDeadlineDays", Number(e.target.value) || 1)}
                  />
                  <p className="text-xs text-muted-foreground">
                    When a device is marked DWF, its deadline auto-fills to this many days out (still editable per
                    device).
                  </p>
                </div>
              </SettingsSection>

              <SettingsSection title="Notifications" description="Alerts surfaced on the dashboard.">
                <ToggleRow
                  label="Low stock alerts"
                  description="Notify when a model drops at or below the low stock threshold."
                  checked={form.notifyLowStock}
                  onCheckedChange={(v) => set("notifyLowStock", v)}
                />
                <ToggleRow
                  label="QC failures"
                  description="Notify when a device fails quality check."
                  checked={form.notifyQcFailures}
                  onCheckedChange={(v) => set("notifyQcFailures", v)}
                />
                <ToggleRow
                  label="iCloud locked devices"
                  description="Notify when a device is blocked from listing due to iCloud lock."
                  checked={form.notifyIcloudLocked}
                  onCheckedChange={(v) => set("notifyIcloudLocked", v)}
                />
                <ToggleRow
                  label="Data wipe overdue"
                  description="Notify when a DWF device passes its data-wipe deadline."
                  checked={form.notifyDwfOverdue}
                  onCheckedChange={(v) => set("notifyDwfOverdue", v)}
                />
              </SettingsSection>

              <SettingsSection title="Account" description="Sign-in and access control.">
                <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-surface-300 bg-surface-50 p-4">
                  <div className="flex items-center gap-2 text-surface-600">
                    <Lock className="size-4" />
                    <span className="text-sm font-medium">Coming soon</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Login, per-user accounts, and permissions are planned. Until then, "Entered By" fields across the
                    app are typed in manually.
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <UserCircle className="size-3.5" /> Signed in as Admin (shared account)
                  </div>
                </div>
              </SettingsSection>
            </div>
          </TabsContent>

          <TabsContent value="lists" className="mt-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <SettingsSection
                title="Technicians"
                description={'Options for "Repair Guy / Technician" on stock entry and the device drawer.'}
              >
                <EditableList
                  items={form.technicians}
                  onChange={(items) => set("technicians", items)}
                  placeholder="Add a technician name…"
                />
              </SettingsSection>

              <SettingsSection title="Suppliers" description="Suggested suppliers on purchase orders and stock entry.">
                <EditableList
                  items={form.suppliers}
                  onChange={(items) => set("suppliers", items)}
                  placeholder="Add a supplier…"
                />
              </SettingsSection>

              <SettingsSection title="Sold-To Channels" description={'Options for "Sold To" when marking a device sold.'}>
                <EditableList
                  items={form.soldToChannels}
                  onChange={(items) => set("soldToChannels", items)}
                  placeholder="Add a channel…"
                />
              </SettingsSection>

              <SettingsSection title="Template Categories" description="Categories used to organize reply templates.">
                <EditableList
                  items={form.templateCategories}
                  onChange={(items) => set("templateCategories", items)}
                  placeholder="Add a category…"
                />
              </SettingsSection>

              <SettingsSection title="Employee Roles" description="Options for the Role field on the Employees page.">
                <EditableList
                  items={form.employeeRoles}
                  onChange={(items) => set("employeeRoles", items)}
                  placeholder="Add a role…"
                />
              </SettingsSection>

              <SettingsSection
                title="QC Checklist Items"
                description="Applied to every device's quality-check checklist when it's added to stock."
              >
                <EditableList
                  items={form.qcChecklistLabels}
                  onChange={(items) => set("qcChecklistLabels", items)}
                  placeholder="Add a checklist item…"
                />
              </SettingsSection>

              <SettingsSection title="Task Categories" description="Options for the Category field when assigning a task.">
                <EditableList
                  items={form.taskCategories}
                  onChange={(items) => set("taskCategories", items)}
                  placeholder="Add a category…"
                />
              </SettingsSection>
            </div>
          </TabsContent>

          <TabsContent value="filters" className="mt-5">
            <p className="mb-4 text-xs text-muted-foreground">
              These stages drive automated behaviour elsewhere (the QC queue, dashboard alerts, stock counts), so
              they can be hidden from filters and pickers but not renamed at the key level. Status labels can be
              customized — the underlying stage stays the same.
            </p>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <SettingsSection
                title="Device Status Stages"
                description="Shown in the Stock filter bar and status pickers. Toggle off to hide, or rename the label."
              >
                <OptionVisibilityList
                  options={STATUS_OPTIONS}
                  hidden={form.hiddenStatuses}
                  onHiddenChange={(v) => set("hiddenStatuses", v)}
                  labels={form.statusLabels}
                  onLabelsChange={(v) => set("statusLabels", v)}
                />
              </SettingsSection>

              <SettingsSection title="Grade Letters" description="Screen/body condition grades used across grading and filters.">
                <OptionVisibilityList
                  options={GRADE_OPTIONS}
                  hidden={form.hiddenGrades}
                  onHiddenChange={(v) => set("hiddenGrades", v)}
                />
              </SettingsSection>

              <SettingsSection title="Data Wipe Status" description="DWP/DWF options shown in filters and stock entry.">
                <OptionVisibilityList
                  options={DATA_WIPE_OPTIONS}
                  hidden={form.hiddenDataWipeStatuses}
                  onHiddenChange={(v) => set("hiddenDataWipeStatuses", v)}
                />
              </SettingsSection>

              <SettingsSection title="Warranty Status" description="Options shown in filters and stock entry.">
                <OptionVisibilityList
                  options={WARRANTY_OPTIONS}
                  hidden={form.hiddenWarrantyStatuses}
                  onHiddenChange={(v) => set("hiddenWarrantyStatuses", v)}
                />
              </SettingsSection>
            </div>
          </TabsContent>
        </Tabs>
      </form>

      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}