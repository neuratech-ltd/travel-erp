import { InvoiceStatus, PaymentMethod } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { calculateInvoiceRefundAccounting } from "../invoice/invoice.calculations.js";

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
  const amount = roundMoney(Number(input.amount));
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

  const accounting = calculateInvoiceRefundAccounting({
    totalClientPrice: invoice.totalClientPrice ?? invoice.billing?.netTotal ?? 0,
    totalProfit: invoice.totalProfit,
    payments: invoice.payments,
    refunds: invoice.refunds,
  });

  if (amount > accounting.totalClientPrice) {
    throw new Error("Refund cannot exceed the remaining invoice balance");
  }
  if (amount > accounting.netReceived) {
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

    const updatedAccounting = calculateInvoiceRefundAccounting({
      totalClientPrice: invoice.totalClientPrice ?? invoice.billing?.netTotal ?? 0,
      totalProfit: invoice.totalProfit,
      payments: invoice.payments,
      refunds: [...invoice.refunds, refund],
    });
    await transaction.invoice.update({
      where: { id: invoiceId },
      data: {
        status: getInvoiceStatus(
          updatedAccounting.totalClientPrice,
          updatedAccounting.netReceived,
        ),
      },
    });

    return refund;
  });
};
