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
  const isFirstUser = (await User.countDocuments()) === 0
  const passwordHash = await bcrypt.hash(password, 12)

  const user = await User.create({
    id: randomUUID(),
    fullName,
    email,
    phone,
    passwordHash,
    role: isFirstUser ? "admin" : "employee",
  })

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

  res.json({ token: issueToken(user), user })
}

export async function me(req, res) {
  const user = await User.findOne({ id: req.auth.sub })
  if (!user) return res.status(404).json({ error: "User not found" })
  res.json({ user })
}
