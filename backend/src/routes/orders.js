import { Router } from "express"

import {
  bulkImportOrders,
  createOrder,
  deleteOrder,
  getOrder,
  listOrders,
  updateOrder,
} from "../controllers/ordersController.js"
import { requireRole } from "../middleware/requireRole.js"

export const ordersRouter = Router()

// Reading/editing the Sales & Orders ledger (revenue/profit) stays admin-only, but any
// authenticated staff member can create an order — this is how a device's sale details
// being saved auto-logs into Sales & Orders, regardless of who marked it sold.
ordersRouter.get("/", requireRole("admin"), listOrders)
ordersRouter.post("/bulk", requireRole("admin"), bulkImportOrders)
ordersRouter.get("/:id", requireRole("admin"), getOrder)
ordersRouter.post("/", createOrder)
ordersRouter.put("/:id", requireRole("admin"), updateOrder)
ordersRouter.delete("/:id", requireRole("admin"), deleteOrder)
