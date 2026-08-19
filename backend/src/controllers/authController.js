import { randomUUID } from "node:crypto"

import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

import { User } from "../models/User.js"

const TOKEN_TTL = "7d"

function issueToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL })
}

export async function signup(req, res) {
  const fullName = (req.body.fullName ?? "").trim()
  const email = (req.body.email ?? "").trim().toLowerCase()
  const password = req.body.password ?? ""
  const phone = (req.body.phone ?? "").trim() || undefined

  if (!fullName || !email || !password) {
    return res.status(400).json({ error: "Full name, email and password are required." })
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." })
  }

  // The first account ever created bootstraps as admin so there's a way into
  // the app; every signup after that is an employee by default. Role is never
  // taken from the request body — a self-serve signup can't grant itself admin.
  // New employee accounts also start "pending" — they can't log in until an
  // admin approves them, so a public signup alone never grants staff access.
  const isFirstUser = (await User.countDocuments()) === 0
  const passwordHash = await bcrypt.hash(password, 12)

  const user = await User.create({
    id: randomUUID(),
    fullName,
    email,
    phone,
    passwordHash,
    role: isFirstUser ? "admin" : "employee",
    status: isFirstUser ? "active" : "pending",
  })

  if (user.status === "pending") {
    return res.status(201).json({
      pending: true,
      message: "Your account has been created and is awaiting admin approval before you can sign in.",
    })
  }

  res.status(201).json({ token: issueToken(user), user })
}

export async function login(req, res) {
  const email = (req.body.email ?? "").trim().toLowerCase()
  const password = req.body.password ?? ""

  const user = await User.findOne({ email })
  const valid = user && (await bcrypt.compare(password, user.passwordHash))
  if (!valid) {
    return res.status(401).json({ error: "Invalid email or password." })
  }
  if (user.status === "pending") {
    return res.status(403).json({ error: "Your account is awaiting admin approval." })
  }

  res.json({ token: issueToken(user), user })
}

export async function listPending(req, res) {
  const users = await User.find({ status: "pending" }).sort({ createdAt: 1 })
  res.json(users)
}

export async function approveUser(req, res) {
  const user = await User.findOneAndUpdate({ id: req.params.id }, { status: "active" }, { new: true })
  if (!user) return res.status(404).json({ error: "Account request not found" })
  res.json(user)
}

export async function rejectUser(req, res) {
  const user = await User.findOneAndDelete({ id: req.params.id, status: "pending" })
  if (!user) return res.status(404).json({ error: "Account request not found" })
  res.status(204).send()
}

export async function me(req, res) {
  const user = await User.findOne({ id: req.auth.sub })
  if (!user) return res.status(404).json({ error: "User not found" })
  res.json({ user })
}
