import { prisma } from "../../lib/prisma.js";
import { InvoiceStatus, InvoiceType } from "@prisma/client";
import { generateInvoiceNo } from "./invoice-number.js";
import {
  calculateHotelVisaFinancials,
  calculatePassengerFinancials,
  calculatePassengerRollups,
  calculateInvoiceRefundAccounting,
  calculateReissueInvoiceFinancials,
  calculateRefundLedgerTotals,
  calculateReissueFinancials,
  calculateTourPackageFinancials,
} from "./invoice.calculations.js";
import {
  assertTicketNumbersUnique,
  assertValidPnr,
  assertPnrsUnique,
} from "./invoice.validators.js";

type DateLike = string | Date | null | undefined;
type NumericLike = string | number | null | undefined;

interface InvoiceContactInput {
  id?: string;
  name?: string;
  email?: string;
}

interface BaseInvoiceInputs {
  clientId?: string;
  client?: InvoiceContactInput | string;
  clientName?: string;
  clientEmail?: string;
  referenceId?: string;
  reference?: InvoiceContactInput | string;
  salesBy?: InvoiceContactInput | string;
  referenceEmail?: string;
  issueDate: DateLike;
  status?: InvoiceStatus | "PAID" | "UNPAID" | "PARTIAL";
}

// ---------------------------------------------------------------
// PASSENGER INPUT (shared shape for Air Ticket / Non-Commission / Reissue)
// ---------------------------------------------------------------
interface PassengerInput {
  paxName: string;
  paxType?: string;
  passportNo?: string;
  contactNo?: string;
  email?: string;
  dob?: DateLike;
  passportIssueDate?: DateLike;
  passportExpiryDate?: DateLike;

  ticketNo?: string;
  originalTicketNo?: string;
  pnr: string;
  route?: string;
  class?: string;
  segment?: string;
  journeyDate?: DateLike;
  returnDate?: DateLike;
  ticketingRemarks?: string;

  baseFare: NumericLike;
  taxesCommission?: NumericLike;
  aitTax?: NumericLike;
  commissionPct?: NumericLike;
  clientPrice: NumericLike;
  discount?: NumericLike;
  extraFee?: NumericLike;
  penalties?: NumericLike;
  fareDifference?: NumericLike;
  taxDifference?: NumericLike;
}

interface AirTicketInputs extends BaseInvoiceInputs {
  airline: string;
  passengers: PassengerInput[];
}

interface NonCommissionInputs extends BaseInvoiceInputs {
  airline?: string;
  passengers: PassengerInput[];
}

interface ReissuePassengerInput extends Omit<PassengerInput, "baseFare" | "clientPrice"> {
  baseFare?: NumericLike;
  clientPrice?: NumericLike;
}

interface ReissueInputs extends BaseInvoiceInputs {
  airline?: string;
  originalInvoiceNo?: string;
  passengers: ReissuePassengerInput[];
  penalties?: NumericLike;
  fareDifference?: NumericLike;
  taxDifference?: NumericLike;
  extraFee?: NumericLike;
  discount?: NumericLike;
}

interface HotelVisaInputs extends BaseInvoiceInputs {
  bookingType: "Hotel" | "Visa";
  hotelName?: string;
  roomType?: string;
  nights?: NumericLike;
  hotelCost?: NumericLike;
  hotelSale?: NumericLike;
  visaCountry?: string;
  visaNo?: string;
  visaCost?: NumericLike;
  visaSale?: NumericLike;
  route?: string;
  paxName?: string;
  passportNo?: string;
  contactNo?: string;
  email?: string;
  dob?: DateLike;
  passportIssueDate?: DateLike;
  passportExpiryDate?: DateLike;
  clientPrice?: NumericLike;
  purchasePrice?: NumericLike;
  profit?: NumericLike;
  extraFee?: NumericLike;
  discount?: NumericLike;
  customerCount?: NumericLike;
  services?: {
    name?: string;
    costPrice?: NumericLike;
    salePrice?: NumericLike;
  }[];
}

interface TourPackageInputs extends BaseInvoiceInputs {
  passportInfo?: {
    passportNo?: string;
    paxName?: string;
    paxType?: string;
    nationalId?: string;
    contactNo?: string;
    email?: string;
    dob?: DateLike;
    dateOfIssue?: DateLike;
    dateOfExpiry?: DateLike;
  };
  ticketInfo?: {
    ticketNo?: string;
    pnr?: string;
    route?: string;
    journeyDate?: DateLike;
    returnDate?: DateLike;
    airline?: string;
    salePrice?: NumericLike;
    costPrice?: NumericLike;
    profit?: NumericLike;
    vendor?: string;
  };
  accommodation?: {
    hotelName?: string;
    hotelLocation?: string;
    roomType?: string;
    checkIn?: DateLike;
    checkOut?: DateLike;
    nights?: NumericLike;
    salePrice?: NumericLike;
    costPrice?: NumericLike;
    profit?: NumericLike;
    vendor?: string;
  };
  transport?: {
    transportType?: string;
    referenceNo?: string;
    description?: string;
    fromDate?: DateLike;
    toDate?: DateLike;
    pickupTime?: string;
    dropoffTime?: string;
    salePrice?: NumericLike;
    costPrice?: NumericLike;
    profit?: NumericLike;
    vendor?: string;
  };
  visaInfo?: {
    visaCategory?: string;
    country?: string;
    visaType?: string;
    visaDeliveryDate?: DateLike;
    visaNo?: string;
    salePrice?: NumericLike;
    costPrice?: NumericLike;
    profit?: NumericLike;
  };
  billing?: {
    unitPrice?: NumericLike;
    costPrice?: NumericLike;
    billingQty?: NumericLike;
    discount?: NumericLike;
    extraFee?: NumericLike;
    totalCost?: NumericLike;
    totalProfit?: NumericLike;
    subTotal?: NumericLike;
    netTotal?: NumericLike;
    agentCommission?: NumericLike;
  };
}

// ---------------------------------------------------------------
// PRIMITIVE HELPERS
// ---------------------------------------------------------------
const toNumber = (value: NumericLike, fallback = 0) => {
  if (value === null || value === undefined || value === "") {
    return fallback;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toDate = (value: DateLike) => {
  if (!value) {
    return undefined;
  }

  const dateValue = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dateValue.getTime())) {
    throw new Error(`Invalid date value: ${String(value)}`);
  }

  return dateValue;
};

const toStatus = (status?: BaseInvoiceInputs["status"]) => {
  if (!status) {
    return InvoiceStatus.UNPAID;
  }

  if (status === "PAID") return InvoiceStatus.PAID;
  if (status === "UNPAID") return InvoiceStatus.UNPAID;
  if (status === "PARTIAL") return InvoiceStatus.PARTIAL;

  return status;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "record";

const normalizeContactInput = (
  value?: InvoiceContactInput | string,
  email?: string,
) => {
  if (!value) {
    return undefined;
  }

  if (typeof value === "string") {
    return { name: value, email };
  }

  return value;
};

// ---------------------------------------------------------------
// RESOLVE / CREATE REFERENCE DATA (Agent removed entirely)
// ---------------------------------------------------------------
const resolveOrCreateClient = async (client?: InvoiceContactInput) => {
  if (client?.id) {
    return client.id;
  }

  if (!client?.name) {
    throw new Error("Client name or client id is required");
  }

  const existingClient = await prisma.client.findFirst({
    where: { name: client.name },
  });

  if (existingClient) {
    return existingClient.id;
  }

  const createdClient = await prisma.client.create({
    data: {
      name: client.name,
      email:
        client.email ??
        `${slugify(client.name)}-${Date.now()}@travel-erp.local`,
    },
  });

  return createdClient.id;
};

const resolveOrCreateEmployee = async (employee?: InvoiceContactInput) => {
  if (employee?.id) {
    return employee.id;
  }

  if (!employee?.name) {
    throw new Error("Reference employee name or id is required");
  }

  const existingEmployee = await prisma.employee.findFirst({
    where: { name: employee.name },
  });

  if (existingEmployee) {
    return existingEmployee.id;
  }

  const createdEmployee = await prisma.employee.create({
    data: {
      name: employee.name,
      email:
        employee.email ??
        `${slugify(employee.name)}-${Date.now()}@travel-erp.local`,
    },
  });

  return createdEmployee.id;
};

const resolveOrCreateVendor = async (vendorName?: string) => {
  if (!vendorName) {
    return undefined;
  }

  const existingVendor = await prisma.vendor.findFirst({
    where: { name: vendorName },
  });

  if (existingVendor) {
    return existingVendor.id;
  }

  const createdVendor = await prisma.vendor.create({
    data: {
      name: vendorName,
      email: `${slugify(vendorName)}-${Date.now()}@travel-erp.local`,
    },
  });

  return createdVendor.id;
};

// ---------------------------------------------------------------
// CORE INVOICE DATA (invoiceNo auto-generated, no dueDate, issueDate)
// ---------------------------------------------------------------
const buildCoreInvoiceData = async (
  data: BaseInvoiceInputs,
  invoiceType: InvoiceType,
) => {
  const clientRef = normalizeContactInput(
    data.client ?? data.clientName,
    data.clientEmail,
  );
  const referenceRef = normalizeContactInput(
    data.reference ?? data.salesBy,
    data.referenceEmail,
  );

  const clientId = data.clientId ?? (await resolveOrCreateClient(clientRef));
  const referenceId =
    data.referenceId ?? (await resolveOrCreateEmployee(referenceRef));

  const invoiceNo = await generateInvoiceNo(invoiceType);

  return {
    invoiceNo,
    type: invoiceType,
    status: toStatus(data.status),
    issueDate: toDate(data.issueDate) ?? new Date(),
    clientId,
    referenceId,
  };
};

// ---------------------------------------------------------------
// PASSENGER RECORD BUILDER + ROLLUPS
// ---------------------------------------------------------------
export const buildPassengerRecord = (
  p: PassengerInput,
  financialMode: "standard" | "non-commission" | "reissue" = "standard",
) => {
  assertValidPnr(p.pnr);

  const reissueFinancials =
    financialMode === "reissue"
      ? calculateReissueFinancials({
          penalties: toNumber(p.penalties),
          fareDifference: toNumber(p.fareDifference),
          taxDifference: toNumber(p.taxDifference),
          extraFee: toNumber(p.extraFee),
          discount: toNumber(p.discount),
        })
      : undefined;
  const baseFare = reissueFinancials?.baseFare ?? toNumber(p.baseFare);
  const taxesCommission = toNumber(p.taxesCommission);
  const aitTax = toNumber(p.aitTax);
  const commissionPct = toNumber(p.commissionPct);
  const clientPrice = reissueFinancials?.clientPrice ?? toNumber(p.clientPrice);
  const discount = toNumber(p.discount);
  const extraFee = toNumber(p.extraFee);

  const financials =
    reissueFinancials ??
    calculatePassengerFinancials({
      baseFare,
      taxesCommission,
      taxesCommissionIsPercentage: financialMode === "non-commission",
      aitTaxPct: aitTax,
      commissionPct,
      clientPrice,
      discount,
      extraFee,
    });

  return {
    paxName: p.paxName,
    paxType: p.paxType,
    passportNo: p.passportNo,
    contactNo: p.contactNo,
    email: p.email,
    dob: toDate(p.dob),
    passportIssueDate: toDate(p.passportIssueDate),
    passportExpiryDate: toDate(p.passportExpiryDate),
    ticketNo: p.ticketNo,
    originalTicketNo: p.originalTicketNo,
    pnr: p.pnr,
    route: p.route,
    class: p.class,
    segment: p.segment,
    journeyDate: toDate(p.journeyDate),
    returnDate: toDate(p.returnDate),
    ticketingRemarks: p.ticketingRemarks,
    baseFare,
    penalties:
      p.penalties === undefined ? undefined : toNumber(p.penalties),
    fareDifference:
      p.fareDifference === undefined ? undefined : toNumber(p.fareDifference),
    taxDifference:
      p.taxDifference === undefined ? undefined : toNumber(p.taxDifference),
    taxesCommission,
    aitTax,
    commissionPct,
    calculatedCommission: financials.calculatedCommission,
    purchaseCost: financials.purchaseCost,
    netCommission: financials.netCommission,
    clientPrice,
    discount,
    extraFee,
    profit: financials.profit,
  };
};

// ---------------------------------------------------------------
// CREATE: AIR TICKET
// ---------------------------------------------------------------
export async function createAirTicketInvoice(data: AirTicketInputs) {
  if (!data.passengers?.length) {
    throw new Error("At least one passenger is required");
  }

  const vendorId = await resolveOrCreateVendor(data.airline);
  const baseData = await buildCoreInvoiceData(data, InvoiceType.AIR_TICKET);

  await assertPnrsUnique(data.passengers.map((p) => p.pnr));
  await assertTicketNumbersUnique(data.passengers.map((p) => p.ticketNo ?? ""));
  const passengers = data.passengers.map((passenger) =>
    buildPassengerRecord(passenger),
  );
  const totals = calculatePassengerRollups(passengers);

  return prisma.invoice.create({
    data: {
      ...baseData,
      vendorId,
      airline: data.airline,
      passengers,
      ...totals,
    },
  });
}

// ---------------------------------------------------------------
// CREATE: NON-COMMISSION
// ---------------------------------------------------------------
export async function createNonCommissionInvoice(data: NonCommissionInputs) {
  if (!data.passengers?.length) {
    throw new Error("At least one passenger is required");
  }

  const vendorId = data.airline
    ? await resolveOrCreateVendor(data.airline)
    : undefined;
  const baseData = await buildCoreInvoiceData(data, InvoiceType.NON_COMMISSION);

  await assertPnrsUnique(data.passengers.map((p) => p.pnr));
  await assertTicketNumbersUnique(data.passengers.map((p) => p.ticketNo ?? ""));
  const passengers = data.passengers.map((passenger) =>
    buildPassengerRecord(passenger, "non-commission"),
  );
  const totals = calculatePassengerRollups(passengers, true);

  return prisma.invoice.create({
    data: {
      ...baseData,
      vendorId,
      airline: data.airline,
      passengers,
      ...totals,
    },
  });
}

// ---------------------------------------------------------------
// CREATE: REISSUE
// ---------------------------------------------------------------
export async function createReissueInvoice(data: ReissueInputs) {
  if (!data.passengers?.length) {
    throw new Error("At least one passenger is required");
  }

  const vendorId = data.airline
    ? await resolveOrCreateVendor(data.airline)
    : undefined;
  const baseData = await buildCoreInvoiceData(data, InvoiceType.REISSUE);

  // PNRs can be reused during an exchange; new ticket numbers remain unique.
  await assertTicketNumbersUnique(data.passengers.map((p) => p.ticketNo ?? ""));
  const reissueFinancials = calculateReissueInvoiceFinancials(
    data.passengers.map((passenger) => ({
      penalties: toNumber(passenger.penalties),
      fareDifference: toNumber(passenger.fareDifference),
      taxDifference: toNumber(passenger.taxDifference),
    })),
    toNumber(data.extraFee ?? data.passengers[0]?.extraFee),
    toNumber(data.discount ?? data.passengers[0]?.discount),
  );
  const passengers = data.passengers.map((passenger, index) =>
    buildPassengerRecord(
      {
        ...passenger,
        baseFare: passenger.baseFare ?? 0,
        clientPrice: passenger.clientPrice ?? 0,
        extraFee: reissueFinancials.passengerFinancials[index].extraFee,
        discount: reissueFinancials.passengerFinancials[index].discount,
      },
      "reissue",
    ),
  );
  const totals = calculatePassengerRollups(passengers);

  return prisma.invoice.create({
    data: {
      ...baseData,
      originalInvoiceNo: data.originalInvoiceNo?.trim() || undefined,
      vendorId,
      airline: data.airline,
      passengers,
      ...totals,
    },
  });
}

// ---------------------------------------------------------------
// CREATE: HOTEL / VISA (unchanged shape, renames applied)
// ---------------------------------------------------------------
export async function createHotelVisaInvoice(data: HotelVisaInputs) {
  if (data.bookingType === "Visa") {
    if (!data.paxName?.trim()) {
      throw new Error("Visa applicant name is required");
    }
    if (!data.passportNo?.trim()) {
      throw new Error("Visa applicant passport number is required");
    }
  }

  const baseData = await buildCoreInvoiceData(
    data,
    data.bookingType === "Hotel" ? InvoiceType.HOTEL : InvoiceType.VISA,
  );

  const customerCount = Math.max(
    1,
    Math.trunc(toNumber(data.customerCount, 1)),
  );
  const hotelServices = (data.services ?? []).map((service) => ({
    name: service.name,
    costPrice: toNumber(service.costPrice),
    salePrice: toNumber(service.salePrice),
  }));
  const financials = calculateHotelVisaFinancials({
    bookingType: data.bookingType,
    hotelServices,
    hotelCost: toNumber(data.hotelCost),
    hotelSale: toNumber(data.hotelSale),
    nights: toNumber(data.nights, 1),
    customerCount,
    visaCost: toNumber(data.visaCost),
    visaSale: toNumber(data.visaSale),
    discount: toNumber(data.discount),
    extraFee: toNumber(data.extraFee),
  });

  return prisma.invoice.create({
    data: {
      ...baseData,
      passengers: data.paxName
        ? [
            {
              paxName: data.paxName,
              passportNo: data.passportNo,
              contactNo: data.contactNo,
              email: data.email,
              dob: toDate(data.dob),
              passportIssueDate: toDate(data.passportIssueDate),
              passportExpiryDate: toDate(data.passportExpiryDate),
              clientPrice: financials.clientPrice,
              purchaseCost: financials.purchaseCost,
              profit: financials.profit,
              extraFee: toNumber(data.extraFee),
              discount: toNumber(data.discount),
              pnr: undefined,
              route:
                data.bookingType === "Hotel"
                  ? data.hotelName
                  : (data.route ??
                    (data.visaCountry
                      ? `Visa: ${data.visaCountry}`
                      : undefined)),
              segment:
                data.bookingType === "Hotel" ? data.roomType : data.visaNo,
            },
          ]
        : undefined,
      totalPurchaseCost: financials.purchaseCost,
      totalClientPrice: financials.clientPrice,
      totalProfit: financials.profit,
      totalExtraFee: toNumber(data.extraFee),
      totalDiscount: toNumber(data.discount),
      hotelCustomerCount:
        data.bookingType === "Hotel" ? customerCount : undefined,
      hotelServices: data.bookingType === "Hotel" ? hotelServices : undefined,
    },
  });
}

export async function createHotelInvoice(
  data: Omit<HotelVisaInputs, "bookingType">,
) {
  return createHotelVisaInvoice({ ...data, bookingType: "Hotel" });
}

export async function createVisaInvoice(
  data: Omit<HotelVisaInputs, "bookingType">,
) {
  return createHotelVisaInvoice({ ...data, bookingType: "Visa" });
}

// ---------------------------------------------------------------
// CREATE: TOUR PACKAGE (unchanged embedded structure, renames applied)
// ---------------------------------------------------------------
export async function createTourPackageInvoice(data: TourPackageInputs) {
  const baseData = await buildCoreInvoiceData(data, InvoiceType.TOUR_PACKAGE);
  const ticketSalePrice = toNumber(data.ticketInfo?.salePrice);
  const ticketCostPrice = toNumber(data.ticketInfo?.costPrice);
  const hotelSalePrice = toNumber(data.accommodation?.salePrice);
  const hotelCostPrice = toNumber(data.accommodation?.costPrice);
  const hotelNights = toNumber(data.accommodation?.nights, 1);
  const visaSalePrice = toNumber(data.visaInfo?.salePrice);
  const visaCostPrice = toNumber(data.visaInfo?.costPrice);
  const transportSalePrice = toNumber(data.transport?.salePrice);
  const transportCostPrice = toNumber(data.transport?.costPrice);
  const discount = toNumber(data.billing?.discount);
  const extraFee = toNumber(data.billing?.extraFee);
  const agentCommission = toNumber(data.billing?.agentCommission);
  const tourFinancials = calculateTourPackageFinancials({
    ticketSalePrice,
    ticketCostPrice,
    hotelSalePrice,
    hotelCostPrice,
    hotelNights,
    visaSalePrice,
    visaCostPrice,
    transportSalePrice,
    transportCostPrice,
    billingQty: toNumber(data.billing?.billingQty, 1),
    discount,
    extraFee,
    agentCommission,
  });

  const passportInfo = data.passportInfo
    ? {
        passportNo: data.passportInfo.passportNo,
        paxName: data.passportInfo.paxName,
        paxType: data.passportInfo.paxType,
        nationalId: data.passportInfo.nationalId,
        contactNo: data.passportInfo.contactNo,
        email: data.passportInfo.email,
        dob: toDate(data.passportInfo.dob),
        dateOfIssue: toDate(data.passportInfo.dateOfIssue),
        dateOfExpiry: toDate(data.passportInfo.dateOfExpiry),
      }
    : undefined;

  const ticketInfo = data.ticketInfo
    ? {
        ticketNo: data.ticketInfo.ticketNo,
        pnr: data.ticketInfo.pnr,
        route: data.ticketInfo.route,
        journeyDate: toDate(data.ticketInfo.journeyDate),
        returnDate: toDate(data.ticketInfo.returnDate),
        airline: data.ticketInfo.airline,
        salePrice: ticketSalePrice,
        costPrice: ticketCostPrice,
        profit: tourFinancials.ticketProfit,
        vendor: data.ticketInfo.vendor,
      }
    : undefined;

  const accommodation = data.accommodation
    ? {
        hotelName: data.accommodation.hotelName,
        hotelLocation: data.accommodation.hotelLocation,
        roomType: data.accommodation.roomType,
        checkIn: toDate(data.accommodation.checkIn),
        checkOut: toDate(data.accommodation.checkOut),
        nights:
          data.accommodation.nights === undefined
            ? undefined
            : hotelNights,
        salePrice: hotelSalePrice,
        costPrice: hotelCostPrice,
        profit: tourFinancials.accommodationProfit,
        vendor: data.accommodation.vendor,
      }
    : undefined;

  const transport = data.transport
    ? {
        transportType: data.transport.transportType,
        referenceNo: data.transport.referenceNo,
        description: data.transport.description,
        fromDate: toDate(data.transport.fromDate),
        toDate: toDate(data.transport.toDate),
        pickupTime: data.transport.pickupTime,
        dropoffTime: data.transport.dropoffTime,
        salePrice: transportSalePrice,
        costPrice: transportCostPrice,
        profit: tourFinancials.transportProfit,
        vendor: data.transport.vendor,
      }
    : undefined;

  const visaInfo = data.visaInfo
    ? {
        visaCategory: data.visaInfo.visaCategory,
        country: data.visaInfo.country,
        visaType: data.visaInfo.visaType,
        visaDeliveryDate: toDate(data.visaInfo.visaDeliveryDate),
        visaNo: data.visaInfo.visaNo,
        salePrice: visaSalePrice,
        costPrice: visaCostPrice,
        profit: tourFinancials.visaProfit,
      }
    : undefined;

  const billing = data.billing
    ? {
        unitPrice: tourFinancials.packageRevenue,
        costPrice: tourFinancials.packageCost,
        billingQty: tourFinancials.billingQty,
        discount,
        extraFee,
        totalCost: tourFinancials.billingTotalCost,
        totalProfit: tourFinancials.billingTotalProfit,
        subTotal: tourFinancials.billingSubtotal,
        netTotal: tourFinancials.billingNetTotal,
        agentCommission,
      }
    : undefined;

  return prisma.invoice.create({
    data: {
      ...baseData,
      airline: ticketInfo?.airline,
      passportInfo,
      ticketInfo,
      accommodation,
      transport,
      visaInfo,
      billing,
      totalPurchaseCost: billing ? tourFinancials.billingTotalCost : 0,
      totalClientPrice: billing ? tourFinancials.billingNetTotal : 0,
      totalProfit: billing ? tourFinancials.billingTotalProfit : 0,
      totalDiscount: billing?.discount ?? 0,
      totalExtraFee: billing?.extraFee ?? 0,
    },
  });
}

// ---------------------------------------------------------------
// READ
// ---------------------------------------------------------------
export const getAllInvoices = async () => {
  const invoices = await prisma.invoice.findMany({
    include: {
      client: true,
      reference: true,
      vendor: true,
      payments: true,
      refunds: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const ledgerEntries = invoices.flatMap((invoice) => {
    const originalAmount =
      invoice.totalClientPrice ?? invoice.billing?.netTotal ?? 0;
    const adjustedTotals = calculateInvoiceRefundAccounting({
      totalClientPrice: originalAmount,
      totalProfit: invoice.totalProfit,
      payments: invoice.payments,
      refunds: invoice.refunds,
    });
    const adjustedInvoice = {
      ...invoice,
      totalClientPrice: adjustedTotals.totalClientPrice,
      totalProfit: adjustedTotals.totalProfit,
      netReceived: adjustedTotals.netReceived,
      dueAmount: adjustedTotals.dueAmount,
    };

    const refundEntries = invoice.refunds.map((refund) => ({
      ...calculateRefundLedgerTotals(refund.amount),
      id: refund.id,
      invoiceNo: refund.refundNo,
      status: "PAID",
      type: "REFUND",
      issueDate: refund.refundDate,
      createdAt: refund.createdAt,
      updatedAt: refund.updatedAt,
      clientId: invoice.clientId,
      client: invoice.client,
      referenceId: invoice.referenceId,
      reference: invoice.reference,
      vendorId: invoice.vendorId,
      vendor: invoice.vendor,
      payments: [],
      refunds: [refund],
      passengers: [],
      billing: null,
      netReceived: 0,
      dueAmount: 0,
    }));

    return [adjustedInvoice, ...refundEntries];
  });

  return ledgerEntries;
};

export const deleteInvoice = async (id: string) => {
  const invoice = await prisma.invoice.findUnique({
    where: { id },
  });

  if (invoice) {
    await prisma.$transaction([
      prisma.refund.deleteMany({ where: { invoiceId: id } }),
      prisma.payment.deleteMany({ where: { invoiceId: id } }),
      prisma.invoice.delete({ where: { id } }),
    ]);
    return { deletedType: "invoice", id };
  }

  const refund = await prisma.refund.findUnique({
    where: { id },
  });

  if (refund) {
    await prisma.refund.delete({ where: { id } });
    return { deletedType: "refund", id };
  }

  throw new Error("Invoice or refund not found");
};
