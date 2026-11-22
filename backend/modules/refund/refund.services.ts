import { InvoiceStatus, PaymentMethod } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

export interface CreateRefundInput {
  amount: number;
  method: PaymentMethod;
  bankChannel?: string;
  refundDate: string | Date;
  reason?: string;
  remarks?: string;
  paymentId?: string;
}

const roundMoney = (value: number) => Number(value.toFixed(2));

const getInvoiceTotal = (invoice: {
  totalClientPrice: number;
  billing: { netTotal: number | null } | null;
}) => invoice.totalClientPrice || invoice.billing?.netTotal || 0;

const getInvoiceStatus = (total: number, received: number) => {
  if (total <= 0 || received <= 0) return InvoiceStatus.UNPAID;
  if (received < total) return InvoiceStatus.PARTIAL;
  return InvoiceStatus.PAID;
};

const nextRefundNumber = async () => {
  const counter = await prisma.counter.upsert({
    where: { id: "refund" },
    update: { value: { increment: 1 } },
    create: { id: "refund", value: 1 },
  });
  return `REF-${String(counter.value).padStart(6, "0")}`;
};

export const getAllRefunds = async () =>
  prisma.refund.findMany({
    include: {
      invoice: {
        include: { client: true, reference: true, payments: true },
      },
      payment: true,
    },
    orderBy: { refundDate: "desc" },
  });

export const getRefundById = async (id: string) =>
  prisma.refund.findUnique({
    where: { id },
    include: { invoice: true, payment: true },
  });

export const createRefund = async (
  invoiceId: string,
  input: CreateRefundInput,
) => {
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Refund amount must be greater than zero");
  }
  if (!Object.values(PaymentMethod).includes(input.method)) {
    throw new Error("Invalid refund method");
  }
  if (input.method === PaymentMethod.BANK && !input.bankChannel?.trim()) {
    throw new Error("Bank channel is required for bank refunds");
  }

  const refundDate = new Date(input.refundDate);
  if (Number.isNaN(refundDate.getTime())) {
    throw new Error("Invalid refund date");
  }

  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true, refunds: true },
  });
  if (!invoice) throw new Error("Invoice not found");

  const originalTotal = roundMoney(getInvoiceTotal(invoice));
  const refundedTotal = roundMoney(
    invoice.refunds.reduce((sum, refund) => sum + refund.amount, 0),
  );
  const receivedTotal = roundMoney(
    invoice.payments.reduce((sum, payment) => sum + payment.amount, 0),
  );
  const adjustedTotal = roundMoney(Math.max(originalTotal - refundedTotal, 0));

  if (amount > adjustedTotal) {
    throw new Error("Refund cannot exceed the remaining invoice balance");
  }
  const refundableReceivedTotal = roundMoney(
    Math.max(receivedTotal - refundedTotal, 0),
  );
  if (amount > refundableReceivedTotal) {
    throw new Error("Refund cannot exceed the amount received for the invoice");
  }

  if (input.paymentId) {
    const payment = await prisma.payment.findUnique({
      where: { id: input.paymentId },
    });
    if (!payment || payment.invoiceId !== invoiceId) {
      throw new Error("Selected payment does not belong to this invoice");
    }
  }

  return prisma.$transaction(async (transaction) => {
    const refundNo = await nextRefundNumber();
    const refund = await transaction.refund.create({
      data: {
        refundNo,
        invoiceId,
        paymentId: input.paymentId || null,
        amount: roundMoney(amount),
        method: input.method,
        bankChannel:
          input.method === PaymentMethod.BANK
            ? input.bankChannel?.trim()
            : null,
        refundDate,
        reason: input.reason?.trim() || null,
        remarks: input.remarks?.trim() || null,
      },
      include: { invoice: true, payment: true },
    });

    const newRefundedTotal = roundMoney(refundedTotal + amount);
    const newAdjustedTotal = roundMoney(
      Math.max(originalTotal - newRefundedTotal, 0),
    );
    await transaction.invoice.update({
      where: { id: invoiceId },
      data: {
        status: getInvoiceStatus(
          newAdjustedTotal,
          roundMoney(receivedTotal - newRefundedTotal),
        ),
      },
    });

    return refund;
  });
};
