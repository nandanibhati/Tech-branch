import { Setting } from "../models/Setting.js"

export async function getSettings(req, res) {
  let settings = await Setting.findOne()
  if (!settings) settings = await Setting.create({})
  res.json(settings)
}

export async function updateSettings(req, res) {
  const settings = await Setting.findOneAndUpdate({}, req.body, {
    new: true,
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true,
  })
  res.json(settings)
}
