import { Router } from "express"

import { approveUser, listPending, login, me, rejectUser, signup } from "../controllers/authController.js"
import { requireAuth } from "../middleware/requireAuth.js"
import { requireRole } from "../middleware/requireRole.js"

export const authRouter = Router()

authRouter.post("/signup", signup)
authRouter.post("/login", login)
authRouter.get("/me", requireAuth, me)

authRouter.get("/pending", requireAuth, requireRole("admin"), listPending)
authRouter.post("/pending/:id/approve", requireAuth, requireRole("admin"), approveUser)
authRouter.delete("/pending/:id", requireAuth, requireRole("admin"), rejectUser)
