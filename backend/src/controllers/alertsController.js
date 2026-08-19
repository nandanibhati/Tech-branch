import { randomUUID } from "node:crypto"

import { Alert } from "../models/Alert.js"

export async function listAlerts(req, res) {
  const alerts = await Alert.find().sort({ createdAt: -1 })
  res.json(alerts)
}

export async function getAlert(req, res) {
  const alert = await Alert.findOne({ id: req.params.id })
  if (!alert) return res.status(404).json({ error: "Alert not found" })
  res.json(alert)
}

export async function createAlert(req, res) {
  const alert = await Alert.create({ id: req.body.id || randomUUID(), ...req.body })
  res.status(201).json(alert)
}

export async function deleteAlert(req, res) {
  const alert = await Alert.findOneAndDelete({ id: req.params.id })
  if (!alert) return res.status(404).json({ error: "Alert not found" })
  res.status(204).send()
}
