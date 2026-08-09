import { Router } from "express"

import {
  createEmployee,
  deleteEmployee,
  getEmployee,
  listEmployees,
  updateEmployee,
} from "../controllers/employeesController.js"

export const employeesRouter = Router()

employeesRouter.get("/", listEmployees)
employeesRouter.get("/:id", getEmployee)
employeesRouter.post("/", createEmployee)
employeesRouter.put("/:id", updateEmployee)
employeesRouter.delete("/:id", deleteEmployee)
