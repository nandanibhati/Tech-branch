import { Router } from "express"

import {
  createDevice,
  deleteDevice,
  getDevice,
  listDevices,
  updateDevice,
} from "../controllers/devicesController.js"

export const devicesRouter = Router()

devicesRouter.get("/", listDevices)
devicesRouter.get("/:id", getDevice)
devicesRouter.post("/", createDevice)
devicesRouter.put("/:id", updateDevice)
devicesRouter.delete("/:id", deleteDevice)
