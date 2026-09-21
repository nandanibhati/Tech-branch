import { clearAuthToken, getAuthToken } from "@/lib/auth-token"
import type { CustomAlert } from "@/types/alert"
import type { AuthUser, UserRole } from "@/types/auth"
import type { Device } from "@/types/device"
import type { Employee } from "@/types/employee"
import type { Note } from "@/types/note"
import type { Order } from "@/types/order"
import type { Part } from "@/types/part"
import type { PurchaseOrder } from "@/types/purchase-order"
import type { Settings } from "@/types/settings"
import type { Task } from "@/types/task"
import type { Template } from "@/types/template"

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken()
  const res = await fetch(`${API_BASE}/api${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  })

  if (res.status === 401) {
    // Stale or expired session — drop the token so the next page load treats
    // this as logged out instead of silently failing every request.
    clearAuthToken()
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error ?? `Request failed with status ${res.status}`)
  }

  if (res.status === 204) return undefined as T
  return res.json()
}

export const authApi = {
  signup: (payload: {
    fullName: string
    email: string
    password: string
    phone?: string
    role?: "employee" | "wholesaler"
  }) =>
    request<{ token: string; user: AuthUser } | { pending: true; message: string }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
  resetPasswordWithToken: (token: string, password: string) =>
    request<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    }),
  me: () => request<{ user: AuthUser }>("/auth/me"),
  listPending: () => request<AuthUser[]>("/auth/pending"),
  approvePending: (id: string) =>
    request<AuthUser>(`/auth/pending/${encodeURIComponent(id)}/approve`, { method: "POST" }),
  rejectPending: (id: string) => request<void>(`/auth/pending/${encodeURIComponent(id)}`, { method: "DELETE" }),
  listUsers: () => request<AuthUser[]>("/auth/users"),
  updateUserRole: (id: string, role: UserRole) =>
    request<AuthUser>(`/auth/users/${encodeURIComponent(id)}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
  resetPassword: (id: string, password: string) =>
    request<AuthUser>(`/auth/users/${encodeURIComponent(id)}/password`, {
      method: "PATCH",
      body: JSON.stringify({ password }),
    }),
  createAccount: (payload: { fullName: string; email: string; password: string; role: UserRole }) =>
    request<AuthUser>("/auth/accounts", { method: "POST", body: JSON.stringify(payload) }),
}

export const alertsApi = {
  list: () => request<CustomAlert[]>("/alerts"),
  create: (alert: Partial<CustomAlert>) =>
    request<CustomAlert>("/alerts", { method: "POST", body: JSON.stringify(alert) }),
  remove: (id: string) => request<void>(`/alerts/${encodeURIComponent(id)}`, { method: "DELETE" }),
}

export const devicesApi = {
  list: () => request<Device[]>("/devices"),
  create: (device: Device) => request<Device>("/devices", { method: "POST", body: JSON.stringify(device) }),
  update: (id: string, patch: Partial<Device>) =>
    request<Device>(`/devices/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/devices/${encodeURIComponent(id)}`, { method: "DELETE" }),
  bulkUpdate: (ids: string[], patch: Partial<Device>) =>
    request<{ matched: number; modified: number; devices: Device[] }>("/devices/bulk", {
      method: "PATCH",
      body: JSON.stringify({ ids, patch }),
    }),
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
  // Boolean-only, unlike list() — any authenticated staff member can call this even though
  // GET /orders itself is admin-only, since it never exposes ledger contents (see
  // OrderController#exists / SecurityConfig).
  exists: (value: string) => request<{ exists: boolean }>(`/orders/exists?value=${encodeURIComponent(value)}`),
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

export const notesApi = {
  list: () => request<Note[]>("/notes"),
  create: (note: Note) => request<Note>("/notes", { method: "POST", body: JSON.stringify(note) }),
  update: (id: string, patch: Partial<Note>) =>
    request<Note>(`/notes/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/notes/${encodeURIComponent(id)}`, { method: "DELETE" }),
}

export const tasksApi = {
  list: () => request<Task[]>("/tasks"),
  create: (task: Task) => request<Task>("/tasks", { method: "POST", body: JSON.stringify(task) }),
  update: (id: string, patch: Partial<Task>) =>
    request<Task>(`/tasks/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(patch) }),
  remove: (id: string) => request<void>(`/tasks/${encodeURIComponent(id)}`, { method: "DELETE" }),
}

// Deliberately not built on request() above — that helper attaches the normal session
// Bearer token and clears it on a 401, neither of which applies here. This page authenticates
// with a completely separate shared secret (X-Master-Key), checked per-request server-side,
// unrelated to any user's login session.
async function masterRequest<T>(masterKey: string, path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api/master${path}`, {
    headers: { "Content-Type": "application/json", "X-Master-Key": masterKey },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error ?? `Request failed with status ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

export const masterApi = {
  listUsers: (key: string) => masterRequest<AuthUser[]>(key, "/users"),
  createUser: (
    key: string,
    payload: { fullName: string; email: string; password: string; role: UserRole }
  ) => masterRequest<AuthUser>(key, "/users", { method: "POST", body: JSON.stringify(payload) }),
  deleteUser: (key: string, id: string) =>
    masterRequest<void>(key, `/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
  updateRole: (key: string, id: string, role: UserRole) =>
    masterRequest<AuthUser>(key, `/users/${encodeURIComponent(id)}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),
  resetPassword: (key: string, id: string, password: string) =>
    masterRequest<AuthUser>(key, `/users/${encodeURIComponent(id)}/password`, {
      method: "PATCH",
      body: JSON.stringify({ password }),
    }),
  impersonate: (key: string, id: string) =>
    masterRequest<{ token: string; user: AuthUser }>(key, `/users/${encodeURIComponent(id)}/impersonate`, {
      method: "POST",
    }),
  getMaintenance: (key: string) => masterRequest<{ enabled: boolean }>(key, "/maintenance"),
  setMaintenance: (key: string, enabled: boolean) =>
    masterRequest<{ enabled: boolean }>(key, "/maintenance", {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    }),
}

// The restricted, field-limited view a wholesaler account can see — a completely separate
// projection from Device (see backend WholesaleDeviceView), not a filtered version of the
// full type. Never add fields here without adding them server-side first.
export interface WholesaleDevice {
  sku: string
  imei: string
  manufacturer: string
  model: string
  capacity: string
  colour: string
  batteryHealth: number | null
  quantity: number
  screenGrade: string | null
  bodyGrade: string | null
  wholesalePrice: number | null
  furtherNotes: string | null
}

export const wholesaleApi = {
  listDevices: () => request<WholesaleDevice[]>("/wholesale/devices"),
}
