import { randomUUID } from "node:crypto"

import { Part } from "../models/Part.js"

export async function listParts(req, res) {
  const parts = await Part.find().sort({ name: 1 })
  res.json(parts)
}

export async function getPart(req, res) {
  const part = await Part.findOne({ id: req.params.id })
  if (!part) return res.status(404).json({ error: "Part not found" })
  res.json(part)
}

export async function createPart(req, res) {
  const part = await Part.create(req.body)
  res.status(201).json(part)
}

export async function updatePart(req, res) {
  const part = await Part.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!part) return res.status(404).json({ error: "Part not found" })
  res.json(part)
}

export async function deletePart(req, res) {
  const part = await Part.findOneAndDelete({ id: req.params.id })
  if (!part) return res.status(404).json({ error: "Part not found" })
  res.status(204).send()
}

export async function usePart(req, res) {
  const quantity = Number(req.body.quantity)
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return res.status(400).json({ error: "Quantity must be a positive number." })
  }

  const usageEntry = {
    id: randomUUID(),
    date: new Date().toISOString().slice(0, 10),
    quantity,
    deviceRef: req.body.deviceRef || undefined,
    note: req.body.note || undefined,
  }

  // Atomic find-and-update: the quantityInStock check and the decrement happen as one
  // operation, so two concurrent requests can't both read the same stock count and both
  // succeed (the read-then-write version of this could take stock negative under load).
  const part = await Part.findOneAndUpdate(
    { id: req.params.id, quantityInStock: { $gte: quantity } },
    { $inc: { quantityInStock: -quantity }, $push: { usageLog: { $each: [usageEntry], $position: 0 } } },
    { new: true, runValidators: true }
  )

  if (!part) {
    const existing = await Part.findOne({ id: req.params.id })
    if (!existing) return res.status(404).json({ error: "Part not found" })
    return res.status(400).json({ error: `Only ${existing.quantityInStock} in stock.` })
  }

  res.json(part)
}
