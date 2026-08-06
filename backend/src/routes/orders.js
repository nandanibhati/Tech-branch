import { Router } from "express"

import {
  bulkImportOrders,
  createOrder,
  deleteOrder,
  getOrder,
  listOrders,
  updateOrder,
} from "../controllers/ordersController.js"

export const ordersRouter = Router()

ordersRouter.get("/", listOrders)
ordersRouter.post("/bulk", bulkImportOrders)
ordersRouter.get("/:id", getOrder)
ordersRouter.post("/", createOrder)
ordersRouter.put("/:id", updateOrder)
ordersRouter.delete("/:id", deleteOrder)
