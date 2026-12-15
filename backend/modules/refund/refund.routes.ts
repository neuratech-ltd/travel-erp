import express from "express";
import * as refundController from "./refund.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

const router: express.Router = express.Router();

router.get("/", requireAuth, refundController.getRefunds);
router.post("/invoice/:invoiceId", requireAuth, refundController.createRefund);
router.get("/:id", requireAuth, refundController.getRefundById);

export default router;
