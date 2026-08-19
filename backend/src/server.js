import "dotenv/config"
import cors from "cors"
import express from "express"

import { connectDB } from "./config/db.js"
import { requireAuth } from "./middleware/requireAuth.js"
import { requireRole } from "./middleware/requireRole.js"
import { alertsRouter } from "./routes/alerts.js"
import { authRouter } from "./routes/auth.js"
import { seedAdminFromEnv } from "./startup/seedAdmin.js"
import { devicesRouter } from "./routes/devices.js"
import { employeesRouter } from "./routes/employees.js"
import { notesRouter } from "./routes/notes.js"
import { ordersRouter } from "./routes/orders.js"
import { partsRouter } from "./routes/parts.js"
import { purchaseOrdersRouter } from "./routes/purchaseOrders.js"
import { settingsRouter } from "./routes/settings.js"
import { tasksRouter } from "./routes/tasks.js"
import { templatesRouter } from "./routes/templates.js"

const app = express()

app.use(cors())
app.use(express.json())

app.get("/health", (req, res) => {
  res.json({ status: "ok" })
})

app.use("/api/auth", authRouter)

app.use("/api/devices", requireAuth, devicesRouter)
app.use("/api/alerts", requireAuth, alertsRouter)
app.use("/api/employees", requireAuth, employeesRouter)
app.use("/api/purchase-orders", requireAuth, requireRole("admin"), purchaseOrdersRouter)
app.use("/api/parts", requireAuth, partsRouter)
app.use("/api/orders", requireAuth, requireRole("admin"), ordersRouter)
app.use("/api/templates", requireAuth, templatesRouter)
app.use("/api/notes", requireAuth, notesRouter)
app.use("/api/tasks", requireAuth, tasksRouter)
app.use("/api/settings", requireAuth, settingsRouter)

app.use((err, req, res, next) => {
  console.error(err)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? "value"
    return res.status(400).json({ error: `A record with that ${field} already exists.` })
  }
  const status = err.name === "ValidationError" || err.name === "CastError" ? 400 : 500
  res.status(status).json({ error: err.message })
})

const PORT = process.env.PORT ?? 8080

connectDB()
  .then(() => seedAdminFromEnv())
  .then(() => {
    app.listen(PORT, () => console.log(`Backend listening on port ${PORT}`))
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message)
    process.exit(1)
  })
