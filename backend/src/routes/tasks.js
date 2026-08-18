import { Router } from "express"

import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from "../controllers/tasksController.js"

export const tasksRouter = Router()

tasksRouter.get("/", listTasks)
tasksRouter.get("/:id", getTask)
tasksRouter.post("/", createTask)
tasksRouter.put("/:id", updateTask)
tasksRouter.delete("/:id", deleteTask)
