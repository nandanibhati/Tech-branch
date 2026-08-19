import { Device } from "../models/Device.js"

export async function listDevices(req, res) {
  const devices = await Device.find().sort({ createdAt: 1 })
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

// Applies the same patch to every device in `ids` — used by the stock list's "Edit selected"
// bulk action so a status/technician/etc change to many devices at once is one request instead
// of N sequential PUTs.
export async function bulkUpdateDevices(req, res) {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : []
  const patch = req.body.patch ?? {}
  if (ids.length === 0) return res.status(400).json({ error: "No devices selected." })

  const result = await Device.updateMany({ id: { $in: ids } }, patch, { runValidators: true })
  const devices = await Device.find({ id: { $in: ids } })
  res.json({ matched: result.matchedCount, modified: result.modifiedCount, devices })
}

export async function deleteDevice(req, res) {
  const device = await Device.findOneAndDelete({ id: req.params.id })
  if (!device) return res.status(404).json({ error: "Device not found" })
  res.status(204).send()
}
