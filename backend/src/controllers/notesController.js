import { randomUUID } from "node:crypto"

import { Note } from "../models/Note.js"

export async function listNotes(req, res) {
  const notes = await Note.find().sort({ createdAt: -1 })
  res.json(notes)
}

export async function getNote(req, res) {
  const note = await Note.findOne({ id: req.params.id })
  if (!note) return res.status(404).json({ error: "Note not found" })
  res.json(note)
}

export async function createNote(req, res) {
  const note = await Note.create({ id: req.body.id || randomUUID(), ...req.body })
  res.status(201).json(note)
}

export async function updateNote(req, res) {
  const note = await Note.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!note) return res.status(404).json({ error: "Note not found" })
  res.json(note)
}

export async function deleteNote(req, res) {
  const note = await Note.findOneAndDelete({ id: req.params.id })
  if (!note) return res.status(404).json({ error: "Note not found" })
  res.status(204).send()
}
