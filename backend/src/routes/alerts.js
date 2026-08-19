import { Router } from "express"

import { createAlert, deleteAlert, getAlert, listAlerts } from "../controllers/alertsController.js"

export const alertsRouter = Router()

alertsRouter.get("/", listAlerts)
alertsRouter.get("/:id", getAlert)
alertsRouter.post("/", createAlert)
alertsRouter.delete("/:id", deleteAlert)
