import { InvoiceType } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { calculateInvoiceRefundAccounting } from "../invoice/invoice.calculations.js";

export interface GeneratedSalesReportRow {
  id: string;
  date: string;
  invoiceNo: string;
  ticketType: string;
  ticketCount: number;
  mrNo: string;
  salesRef: string;
  ticketReissue: number;
  admaVoidCharge: number;
  visaAppFee: number;
  hotelBooking: number;
  ticket: number;
  totalSales: number;
  receivedDate: string;
  cash: number;
  bankBrac: number;
  bankPubali: number;
  bankDbbl: number;
  totalReceived: number;
  dueAmount: number;
}

const toMoney = (value?: number | null) => Number((value ?? 0).toFixed(2));

const getTicketTypeLabel = (type: InvoiceType) => {
  if (type === InvoiceType.AIR_TICKET) {
    return "Air Ticket";
  }

  if (type === InvoiceType.NON_COMMISSION) {
    return "Non-Commission";
  }

  if (type === InvoiceType.REISSUE) {
    return "Reissue";
  }

  if (type === InvoiceType.HOTEL) {
    return "Hotel";
  }

  if (type === InvoiceType.VISA) {
    return "Visa";
  }

  return "Tour Package";
};

const getTicketCount = (invoice: {
  type: InvoiceType;
  passengers: unknown[];
  billing?: { billingQty?: number | null } | null;
}) => {
  if (
    invoice.type === InvoiceType.AIR_TICKET ||
    invoice.type === InvoiceType.NON_COMMISSION ||
    invoice.type === InvoiceType.REISSUE
  ) {
    return invoice.passengers.length || 1;
  }

  return invoice.billing?.billingQty ?? 1;
};

const getAllReports = async () => {
  try {
    const invoices = await prisma.invoice.findMany({
      include: {
        reference: true,
        payments: true,
        refunds: true,
      },
      orderBy: {
        issueDate: "desc",
      },
    });

    const rows: GeneratedSalesReportRow[] = invoices.map((invoice) => {
      const accounting = calculateInvoiceRefundAccounting({
        totalClientPrice: invoice.totalClientPrice,
        totalProfit: invoice.totalProfit,
        payments: invoice.payments,
        refunds: invoice.refunds,
      });
      const clientPrice = accounting.totalClientPrice;

      const admaVoidCharge =
        invoice.type === InvoiceType.REISSUE
          ? Math.min(toMoney(invoice.totalExtraFee), clientPrice)
          : 0;
      const ticketReissue =
        invoice.type === InvoiceType.REISSUE
          ? toMoney(clientPrice - admaVoidCharge)
          : 0;
      const visaAppFee = invoice.type === InvoiceType.VISA ? clientPrice : 0;
      const hotelBooking = invoice.type === InvoiceType.HOTEL ? clientPrice : 0;
      const ticket =
        invoice.type === InvoiceType.AIR_TICKET ||
        invoice.type === InvoiceType.NON_COMMISSION ||
        invoice.type === InvoiceType.TOUR_PACKAGE
          ? clientPrice
          : 0;

      const totalSales = clientPrice;
      const cash = accounting.cash;
      const bankBrac = accounting.bankBrac;
      const bankPubali = accounting.bankPubali;
      const bankDbbl = accounting.bankDbbl;
      const totalReceived = accounting.netReceived;
      const dueAmount = accounting.dueAmount;

      const latestPayment = [...invoice.payments].sort(
        (a, b) =>
          new Date(b.receivedDate).getTime() -
          new Date(a.receivedDate).getTime(),
      )[0];

      return {
        id: invoice.id,
        date: invoice.issueDate.toISOString(),
        invoiceNo: invoice.invoiceNo,
        ticketType: getTicketTypeLabel(invoice.type),
        ticketCount: getTicketCount(invoice),
        mrNo: latestPayment?.remarks ?? "",
        salesRef: invoice.reference?.name ?? "",
        ticketReissue,
        admaVoidCharge,
        visaAppFee,
        hotelBooking,
        ticket,
        totalSales,
        receivedDate: latestPayment?.receivedDate?.toISOString() ?? "",
        cash,
        bankBrac,
        bankPubali,
        bankDbbl,
        totalReceived,
        dueAmount,
      };
    });

    return rows;
  } catch (error) {
    console.error("Error generating sales reports:", error);
    throw error;
  }
};

const getReportById = async (id: string) => {
  const allReports = await getAllReports();
  return allReports.find((report) => report.id === id) ?? null;
};

export { getAllReports, getReportById };
