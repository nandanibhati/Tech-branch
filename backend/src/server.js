import "dotenv/config"
import cors from "cors"
import express from "express"

import { connectDB } from "./config/db.js"
import { devicesRouter } from "./routes/devices.js"
import { employeesRouter } from "./routes/employees.js"
import { ordersRouter } from "./routes/orders.js"
import { partsRouter } from "./routes/parts.js"
import { purchaseOrdersRouter } from "./routes/purchaseOrders.js"
import { settingsRouter } from "./routes/settings.js"
import { templatesRouter } from "./routes/templates.js"

const app = express()

app.use(cors())
app.use(express.json())

app.get("/health", (req, res) => {
  res.json({ status: "ok" })
})

app.use("/api/devices", devicesRouter)
app.use("/api/employees", employeesRouter)
app.use("/api/purchase-orders", purchaseOrdersRouter)
app.use("/api/parts", partsRouter)
app.use("/api/orders", ordersRouter)
app.use("/api/templates", templatesRouter)
app.use("/api/settings", settingsRouter)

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
  .then(() => {
    app.listen(PORT, () => console.log(`Backend listening on port ${PORT}`))
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message)
    process.exit(1)
  })
