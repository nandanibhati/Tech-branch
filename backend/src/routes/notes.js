import { Router } from "express"

import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  updateNote,
} from "../controllers/notesController.js"

export const notesRouter = Router()

notesRouter.get("/", listNotes)
notesRouter.get("/:id", getNote)
notesRouter.post("/", createNote)
notesRouter.put("/:id", updateNote)
notesRouter.delete("/:id", deleteNote)
