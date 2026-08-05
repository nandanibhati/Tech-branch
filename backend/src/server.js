import "dotenv/config"
import cors from "cors"
import express from "express"

import { connectDB } from "./config/db.js"
import { devicesRouter } from "./routes/devices.js"

const app = express()

app.use(cors())
app.use(express.json())

app.get("/health", (req, res) => {
  res.json({ status: "ok" })
})

app.use("/api/devices", devicesRouter)

app.use((err, req, res, next) => {
  console.error(err)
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
