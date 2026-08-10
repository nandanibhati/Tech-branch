import type { Device } from "@/types/device"
import type { Employee } from "@/types/employee"
import type { Order } from "@/types/order"
import type { Part } from "@/types/part"
import type { PurchaseOrder } from "@/types/purchase-order"
import type { Settings } from "@/types/settings"
import type { Template } from "@/types/template"

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error ?? `Request failed with status ${res.status}`)
  }

  if (res.status === 204) return undefined as T
  return res.json()
}

export const devicesApi = {
  list: () => request<Device[]>("/devices"),
  create: (device: Device) => request<Device>("/devices", { method: "POST", body: JSON.stringify(device) }),
  update: (id: string, patch: Partial<Device>) =>
    request<Device>(`/devices/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/devices/${encodeURIComponent(id)}`, { method: "DELETE" }),
}

export const purchaseOrdersApi = {
  list: () => request<PurchaseOrder[]>("/purchase-orders"),
  create: (po: PurchaseOrder) =>
    request<PurchaseOrder>("/purchase-orders", { method: "POST", body: JSON.stringify(po) }),
  update: (id: string, patch: Partial<PurchaseOrder>) =>
    request<PurchaseOrder>(`/purchase-orders/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    }),
  remove: (id: string) => request<void>(`/purchase-orders/${encodeURIComponent(id)}`, { method: "DELETE" }),
}

export const partsApi = {
  list: () => request<Part[]>("/parts"),
  create: (part: Part) => request<Part>("/parts", { method: "POST", body: JSON.stringify(part) }),
  update: (id: string, patch: Partial<Part>) =>
    request<Part>(`/parts/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/parts/${encodeURIComponent(id)}`, { method: "DELETE" }),
  use: (id: string, payload: { quantity: number; deviceRef?: string; note?: string }) =>
    request<Part>(`/parts/${encodeURIComponent(id)}/use`, { method: "POST", body: JSON.stringify(payload) }),
}

export const ordersApi = {
  list: () => request<Order[]>("/orders"),
  create: (order: Order) => request<Order>("/orders", { method: "POST", body: JSON.stringify(order) }),
  update: (id: string, patch: Partial<Order>) =>
    request<Order>(`/orders/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/orders/${encodeURIComponent(id)}`, { method: "DELETE" }),
  bulkImport: (rows: Record<string, unknown>[]) =>
    request<{ success: boolean; count: number }>("/orders/bulk", { method: "POST", body: JSON.stringify(rows) }),
}

export const employeesApi = {
  list: () => request<Employee[]>("/employees"),
  create: (employee: Employee) => request<Employee>("/employees", { method: "POST", body: JSON.stringify(employee) }),
  update: (id: string, patch: Partial<Employee>) =>
    request<Employee>(`/employees/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/employees/${encodeURIComponent(id)}`, { method: "DELETE" }),
}

export const settingsApi = {
  get: () => request<Settings>("/settings"),
  update: (patch: Partial<Settings>) => request<Settings>("/settings", { method: "PUT", body: JSON.stringify(patch) }),
}

export const templatesApi = {
  list: () => request<Template[]>("/templates"),
  create: (template: Template) =>
    request<Template>("/templates", { method: "POST", body: JSON.stringify(template) }),
  update: (id: string, patch: Partial<Template>) =>
    request<Template>(`/templates/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/templates/${encodeURIComponent(id)}`, { method: "DELETE" }),
}
