import { randomUUID } from "node:crypto"

import { Employee } from "../models/Employee.js"

export async function listEmployees(req, res) {
  const employees = await Employee.find().sort({ name: 1 })
  res.json(employees)
}

export async function getEmployee(req, res) {
  const employee = await Employee.findOne({ id: req.params.id })
  if (!employee) return res.status(404).json({ error: "Employee not found" })
  res.json(employee)
}

export async function createEmployee(req, res) {
  const employee = await Employee.create({ id: req.body.id || randomUUID(), ...req.body })
  res.status(201).json(employee)
}

export async function updateEmployee(req, res) {
  const employee = await Employee.findOneAndUpdate({ id: req.params.id }, req.body, {
    new: true,
    runValidators: true,
  })
  if (!employee) return res.status(404).json({ error: "Employee not found" })
  res.json(employee)
}

export async function deleteEmployee(req, res) {
  const employee = await Employee.findOneAndDelete({ id: req.params.id })
  if (!employee) return res.status(404).json({ error: "Employee not found" })
  res.status(204).send()
}
