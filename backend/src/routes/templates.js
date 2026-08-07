import { Router } from "express"

import {
  createTemplate,
  deleteTemplate,
  getTemplate,
  listTemplates,
  updateTemplate,
} from "../controllers/templatesController.js"

export const templatesRouter = Router()

templatesRouter.get("/", listTemplates)
templatesRouter.get("/:id", getTemplate)
templatesRouter.post("/", createTemplate)
templatesRouter.put("/:id", updateTemplate)
templatesRouter.delete("/:id", deleteTemplate)
