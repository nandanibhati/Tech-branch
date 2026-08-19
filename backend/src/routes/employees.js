import { Router } from "express"

import {
  createEmployee,
  deleteEmployee,
  getEmployee,
  listEmployees,
  updateEmployee,
} from "../controllers/employeesController.js"
import { requireRole } from "../middleware/requireRole.js"

export const employeesRouter = Router()

// Reading the roster is needed broadly (e.g. Tasks assignment, open to all staff);
// only admins can manage it, matching the Employees page's admin-only nav gate.
employeesRouter.get("/", listEmployees)
employeesRouter.get("/:id", getEmployee)
employeesRouter.post("/", requireRole("admin"), createEmployee)
employeesRouter.put("/:id", requireRole("admin"), updateEmployee)
employeesRouter.delete("/:id", requireRole("admin"), deleteEmployee)
