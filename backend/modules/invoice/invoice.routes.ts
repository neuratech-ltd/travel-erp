import express from "express";
import * as invoiceController from "./invoice.controller.js";
import { requireAuth } from "../auth/auth.middleware.js";

const router: express.Router = express.Router();

router.post(
  "/air-ticket",
  requireAuth,
  invoiceController.createAirTicketInvoiceController,
);
router.post(
  "/hotel-visa",
  requireAuth,
  invoiceController.createHotelVisaInvoiceController,
);
router.post(
  "/hotel",
  requireAuth,
  invoiceController.createHotelInvoiceController,
);
router.post(
  "/visa",
  requireAuth,
  invoiceController.createVisaInvoiceController,
);
router.post(
  "/non-commission",
  requireAuth,
  invoiceController.createNonCommissionInvoiceController,
);
router.post(
  "/reissue",
  requireAuth,
  invoiceController.createReissueInvoiceController,
);
router.post(
  "/tour-package",
  requireAuth,
  invoiceController.createTourPackageInvoiceController,
);
router.get("/", requireAuth, invoiceController.getAllInvoicesController);
router.delete("/:id", requireAuth, invoiceController.deleteInvoiceController);

export default router;
