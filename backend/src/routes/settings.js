import { Router } from "express"

import { getSettings, updateSettings } from "../controllers/settingsController.js"
import { requireRole } from "../middleware/requireRole.js"

export const settingsRouter = Router()

// Reading settings is needed broadly (repair grouping, manual entry defaults,
// dashboard) so every authenticated staff member can GET; only admins can change them.
settingsRouter.get("/", getSettings)
settingsRouter.put("/", requireRole("admin"), updateSettings)
