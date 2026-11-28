import { Router } from "express";
import {
  importIurController,
  listIurImportsController,
  getIurImportController,
  getIurSuggestionsController,
  getIurImportByTicketController,
  scanIurDirectoryController,
  getIurConfigurationController,
  saveIurConfigurationController,
} from "./iur.controller.js";

import { requireAuth } from "../auth/auth.middleware.js";

const router = Router();

// function authenticateIurAgent(
//   req: import("express").Request,
//   res: import("express").Response,
//   next: import("express").NextFunction,
// ) {
//   const expected = process.env.IUR_IMPORT_API_KEY;
//   const authorization = req.header("authorization");

//   if (!expected || authorization !== `Bearer ${expected}`) {
//     return res.status(401).json({
//       message: "Unauthorized IUR agent",
//     });
//   }

//   next();
// }

// For initial testing, protect every IUR route with the
// integration key. Later, use separate agent and user auth.
router.post("/import", requireAuth, importIurController);

router.post("/scan", requireAuth, scanIurDirectoryController);

router.get("/configuration", requireAuth, getIurConfigurationController);

router.put("/configuration", requireAuth, saveIurConfigurationController);

router.get("/imports", requireAuth, listIurImportsController);

router.get("/suggestions", requireAuth, getIurSuggestionsController);

router.get(
  "/imports/by-ticket/:ticketNumber",
  requireAuth,
  getIurImportByTicketController,
);

router.get("/imports/:id", requireAuth, getIurImportController);

export default router;
