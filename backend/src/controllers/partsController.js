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

  const part = await Part.findOne({ id: req.params.id })
  if (!part) return res.status(404).json({ error: "Part not found" })
  if (part.quantityInStock < quantity) {
    return res.status(400).json({ error: `Only ${part.quantityInStock} in stock.` })
  }

  part.quantityInStock -= quantity
  part.usageLog.unshift({
    id: randomUUID(),
    date: new Date().toISOString().slice(0, 10),
    quantity,
    deviceRef: req.body.deviceRef || undefined,
    note: req.body.note || undefined,
  })
  await part.save()
  res.json(part)
}
