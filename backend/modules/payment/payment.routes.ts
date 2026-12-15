import express from "express";
import * as paymentController from "./payment.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

const router: express.Router = express.Router();

router.get("/", requireAuth, paymentController.getPayments);
router.post(
  "/invoice/:invoiceId",
  requireAuth,
  paymentController.createPaymentController,
);
router.get("/:id", requireAuth, paymentController.getPaymentByIdController);

export default router;
