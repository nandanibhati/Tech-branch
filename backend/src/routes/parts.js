import { Router } from "express"

import {
  createPart,
  deletePart,
  getPart,
  listParts,
  updatePart,
  usePart,
} from "../controllers/partsController.js"

export const partsRouter = Router()

partsRouter.get("/", listParts)
partsRouter.get("/:id", getPart)
partsRouter.post("/", createPart)
partsRouter.put("/:id", updatePart)
partsRouter.delete("/:id", deletePart)
partsRouter.post("/:id/use", usePart)
