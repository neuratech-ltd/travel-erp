import express from "express";
import * as salesReportController from "./salesReport.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

const router: express.Router = express.Router();

router.get("/", requireAuth, salesReportController.getSalesReport);
router.get("/:id", requireAuth, salesReportController.getReportByIdController);

export default router;
