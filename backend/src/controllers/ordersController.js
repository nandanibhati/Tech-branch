import { randomUUID } from "node:crypto"

import { Order } from "../models/Order.js"

export async function listOrders(req, res) {
  const orders = await Order.find().sort({ createdAt: -1 })
  res.json(orders)
}

export async function getOrder(req, res) {
  const order = await Order.findOne({ id: req.params.id })
  if (!order) return res.status(404).json({ error: "Order not found" })
  res.json(order)
}

export async function createOrder(req, res) {
  const order = await Order.create({ id: req.body.id || randomUUID(), ...req.body })
  res.status(201).json(order)
}

export async function updateOrder(req, res) {
  const order = await Order.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!order) return res.status(404).json({ error: "Order not found" })
  res.json(order)
}

export async function deleteOrder(req, res) {
  const order = await Order.findOneAndDelete({ id: req.params.id })
  if (!order) return res.status(404).json({ error: "Order not found" })
  res.status(204).send()
}

function pick(row, ...keys) {
  for (const key of keys) {
    const value = row[key]
    if (value !== undefined && value !== null && String(value).trim() !== "") return value
  }
  return undefined
}

function toNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

const VALID_STATUSES = ["Pending", "Hold", "Expecting", "Shipped", "Delivered", "Returned", "Cancelled", "Partial Refund"]

function normalizeImportRow(row) {
  const quantity = toNumber(pick(row, "quantity", "Quantity", "qty", "Qty")) || 1
  const costPrice = toNumber(pick(row, "costPrice", "Cost Price", "cost", "Cost"))
  const sellingPrice = toNumber(pick(row, "sellingPrice", "Selling Price", "price", "Price"))
  const ebayFee = toNumber(pick(row, "ebayFee", "eBay Fee", "Platform Fee", "platformFee"))
  const adFee = toNumber(pick(row, "adFee", "Ad Fee"))
  const deliveryCost = toNumber(pick(row, "deliveryCost", "Delivery Cost", "delivery", "Delivery"))
  const revenue = quantity * sellingPrice
  const totalCost = quantity * costPrice + ebayFee + adFee + deliveryCost
  const profit = revenue - totalCost
  const margin = revenue > 0 ? Number(((profit / revenue) * 100).toFixed(2)) : 0

  const orderId = String(pick(row, "orderId", "Order ID", "order id") ?? "")
  const rawStatus = pick(row, "status", "Status")
  const status = VALID_STATUSES.includes(rawStatus) ? rawStatus : "Pending"
  const rawCourier = pick(row, "courierScanned", "Courier Scanned")
  const courierScanned = rawCourier === "Yes" || rawCourier === "No" ? rawCourier : "No"

  return {
    id: randomUUID(),
    site: pick(row, "site", "Site") ?? "Unknown",
    orderId,
    sku: pick(row, "sku", "SKU"),
    product: pick(row, "product", "Product"),
    date: pick(row, "date", "Date"),
    quantity,
    costPrice,
    sellingPrice,
    ebayFee,
    adFee,
    deliveryCost,
    revenue,
    profit,
    margin,
    status,
    courierScanned,
    trackingNo: pick(row, "trackingNo", "Tracking No", "Tracking Number"),
    notes: pick(row, "notes", "Notes"),
    employeeName: pick(row, "employeeName", "Employee", "Employee Name"),
  }
}

export async function bulkImportOrders(req, res) {
  const rows = Array.isArray(req.body) ? req.body : []
  const normalized = rows.map(normalizeImportRow).filter((r) => r.orderId)
  const created = normalized.length ? await Order.insertMany(normalized) : []
  res.status(201).json({ success: true, count: created.length })
}
