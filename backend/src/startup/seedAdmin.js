import { randomUUID } from "node:crypto"

import bcrypt from "bcryptjs"

import { User } from "../models/User.js"

// Lets an operator pin the admin account via environment variables instead of
// relying on "the first person to sign up becomes admin" — set once and every
// boot syncs the account to match, so rotating the password just means
// updating the env var and restarting.
export async function seedAdminFromEnv() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD

  if (!email || !password) return

  const fullName = process.env.ADMIN_NAME?.trim() || "Admin"
  const passwordHash = await bcrypt.hash(password, 12)

  const existing = await User.findOne({ email })
  if (existing) {
    existing.passwordHash = passwordHash
    existing.role = "admin"
    existing.status = "active"
    await existing.save()
    console.log(`Synced admin account from env: ${email}`)
  } else {
    await User.create({ id: randomUUID(), fullName, email, passwordHash, role: "admin", status: "active" })
    console.log(`Created admin account from env: ${email}`)
  }
}
