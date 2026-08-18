import { randomUUID } from "node:crypto"

import { Task } from "../models/Task.js"

export async function listTasks(req, res) {
  const tasks = await Task.find().sort({ createdAt: -1 })
  res.json(tasks)
}

export async function getTask(req, res) {
  const task = await Task.findOne({ id: req.params.id })
  if (!task) return res.status(404).json({ error: "Task not found" })
  res.json(task)
}

export async function createTask(req, res) {
  const task = await Task.create({ id: req.body.id || randomUUID(), ...req.body })
  res.status(201).json(task)
}

export async function updateTask(req, res) {
  const task = await Task.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!task) return res.status(404).json({ error: "Task not found" })
  res.json(task)
}

export async function deleteTask(req, res) {
  const task = await Task.findOneAndDelete({ id: req.params.id })
  if (!task) return res.status(404).json({ error: "Task not found" })
  res.status(204).send()
}
