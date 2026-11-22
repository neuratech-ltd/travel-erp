import { Request, Response } from "express";
import {
  createRefund as createRefundService,
  getAllRefunds,
  getRefundById as getRefundByIdService,
  CreateRefundInput,
} from "./refund.services.js";

export const getRefunds = async (_req: Request, res: Response) => {
  try {
    const refunds = await getAllRefunds();
    res.status(200).json({ success: true, data: refunds });
  } catch (error) {
    console.error("Error fetching refunds:", error);
    res.status(500).json({ success: false, message: "Failed to fetch refunds" });
  }
};

export const getRefundById = async (req: Request, res: Response) => {
  try {
    const refund = await getRefundByIdService(req.params.id);
    if (!refund) {
      res.status(404).json({ success: false, message: "Refund not found" });
      return;
    }
    res.status(200).json({ success: true, data: refund });
  } catch (error) {
    console.error("Error fetching refund:", error);
    res.status(500).json({ success: false, message: "Failed to fetch refund" });
  }
};

export const createRefund = async (req: Request, res: Response) => {
  try {
    const refund = await createRefundService(
      req.params.invoiceId,
      req.body as CreateRefundInput,
    );
    res.status(201).json({ success: true, data: refund });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create refund";
    const status = message === "Invoice not found" ? 404 : 400;
    res.status(status).json({ success: false, message });
  }
};
