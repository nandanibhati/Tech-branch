import { PurchaseOrder } from "../models/PurchaseOrder.js"

export async function listPurchaseOrders(req, res) {
  const purchaseOrders = await PurchaseOrder.find().sort({ createdAt: -1 })
  res.json(purchaseOrders)
}

export async function getPurchaseOrder(req, res) {
  const purchaseOrder = await PurchaseOrder.findOne({ id: req.params.id })
  if (!purchaseOrder) return res.status(404).json({ error: "Purchase order not found" })
  res.json(purchaseOrder)
}

export async function createPurchaseOrder(req, res) {
  const purchaseOrder = await PurchaseOrder.create(req.body)
  res.status(201).json(purchaseOrder)
}

export async function updatePurchaseOrder(req, res) {
  const purchaseOrder = await PurchaseOrder.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!purchaseOrder) return res.status(404).json({ error: "Purchase order not found" })
  res.json(purchaseOrder)
}

export async function deletePurchaseOrder(req, res) {
  const purchaseOrder = await PurchaseOrder.findOneAndDelete({ id: req.params.id })
  if (!purchaseOrder) return res.status(404).json({ error: "Purchase order not found" })
  res.status(204).send()
}
