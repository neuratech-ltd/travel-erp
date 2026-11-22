import express from "express";
import * as refundController from "./refund.controller.js";

const router: express.Router = express.Router();

router.get("/", refundController.getRefunds);
router.post("/invoice/:invoiceId", refundController.createRefund);
router.get("/:id", refundController.getRefundById);

export default router;
