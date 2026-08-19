import { Router } from "express"

import {
  bulkUpdateDevices,
  createDevice,
  deleteDevice,
  getDevice,
  listDevices,
  updateDevice,
} from "../controllers/devicesController.js"

export const devicesRouter = Router()

devicesRouter.get("/", listDevices)
devicesRouter.patch("/bulk", bulkUpdateDevices)
devicesRouter.get("/:id", getDevice)
devicesRouter.post("/", createDevice)
devicesRouter.put("/:id", updateDevice)
devicesRouter.delete("/:id", deleteDevice)
