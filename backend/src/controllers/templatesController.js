import { randomUUID } from "node:crypto"

import { Template } from "../models/Template.js"

export async function listTemplates(req, res) {
  const templates = await Template.find().sort({ createdAt: -1 })
  res.json(templates)
}

export async function getTemplate(req, res) {
  const template = await Template.findOne({ id: req.params.id })
  if (!template) return res.status(404).json({ error: "Template not found" })
  res.json(template)
}

export async function createTemplate(req, res) {
  const template = await Template.create({ id: req.body.id || randomUUID(), ...req.body })
  res.status(201).json(template)
}

export async function updateTemplate(req, res) {
  const template = await Template.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!template) return res.status(404).json({ error: "Template not found" })
  res.json(template)
}

export async function deleteTemplate(req, res) {
  const template = await Template.findOneAndDelete({ id: req.params.id })
  if (!template) return res.status(404).json({ error: "Template not found" })
  res.status(204).send()
}
