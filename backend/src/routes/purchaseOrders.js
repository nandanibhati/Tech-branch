import { Router } from "express"

import {
  createPurchaseOrder,
  deletePurchaseOrder,
  getPurchaseOrder,
  listPurchaseOrders,
  updatePurchaseOrder,
} from "../controllers/purchaseOrdersController.js"

export const purchaseOrdersRouter = Router()

purchaseOrdersRouter.get("/", listPurchaseOrders)
purchaseOrdersRouter.get("/:id", getPurchaseOrder)
purchaseOrdersRouter.post("/", createPurchaseOrder)
purchaseOrdersRouter.put("/:id", updatePurchaseOrder)
purchaseOrdersRouter.delete("/:id", deletePurchaseOrder)
