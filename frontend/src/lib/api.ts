import type { Device } from "@/types/device"
import type { PurchaseOrder } from "@/types/purchase-order"

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080"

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
