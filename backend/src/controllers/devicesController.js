import { Device } from "../models/Device.js"

export async function listDevices(req, res) {
  const devices = await Device.find().sort({ createdAt: -1 })
  res.json(devices)
}

export async function getDevice(req, res) {
  const device = await Device.findOne({ id: req.params.id })
  if (!device) return res.status(404).json({ error: "Device not found" })
  res.json(device)
}

export async function createDevice(req, res) {
  const device = await Device.create(req.body)
  res.status(201).json(device)
}

export async function updateDevice(req, res) {
  const device = await Device.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!device) return res.status(404).json({ error: "Device not found" })
  res.json(device)
}

export async function deleteDevice(req, res) {
  const device = await Device.findOneAndDelete({ id: req.params.id })
  if (!device) return res.status(404).json({ error: "Device not found" })
  res.status(204).send()
}
