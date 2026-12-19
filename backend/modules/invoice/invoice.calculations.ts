export const roundMoney = (value: number) => Number(value.toFixed(2));

export const percentageToAmount = (base: number, percentage: number) =>
  roundMoney((base * percentage) / 100);

export interface PassengerFinancialInputs {
  baseFare: number;
  taxesCommission: number;
  taxesCommissionIsPercentage?: boolean;
  aitTaxPct: number;
  commissionPct: number;
  clientPrice: number;
  discount: number;
  extraFee: number;
  profitCalculation?: "adjusted-client-price" | "client-price-minus-cost";
}

export const calculatePassengerFinancials = ({
  baseFare,
  taxesCommission,
  taxesCommissionIsPercentage = false,
  aitTaxPct,
  commissionPct,
  clientPrice,
  discount,
  extraFee,
  profitCalculation = "adjusted-client-price",
}: PassengerFinancialInputs) => {
  const taxesCommissionAmount = taxesCommissionIsPercentage
    ? percentageToAmount(baseFare, taxesCommission)
    : roundMoney(taxesCommission);
  const aitTaxAmount = percentageToAmount(baseFare, aitTaxPct);
  const calculatedCommission = percentageToAmount(baseFare, commissionPct);
  const purchaseCost = roundMoney(
    baseFare +
      taxesCommissionAmount +
      aitTaxAmount -
      calculatedCommission,
  );
  const netCommission = roundMoney(calculatedCommission - extraFee);
  const profit = roundMoney(
    profitCalculation === "client-price-minus-cost"
      ? clientPrice - purchaseCost
      : clientPrice - purchaseCost - discount + extraFee,
  );
  const grossMargin = roundMoney(clientPrice - baseFare);

  return {
    taxesCommissionAmount,
    aitTaxAmount,
    calculatedCommission,
    purchaseCost,
    netCommission,
    profit,
    grossMargin,
  };
};

export interface NonCommissionFinancialInputs {
  grossFare: number;
  taxesCommissionPct: number;
  aitTaxPct: number;
  clientPrice: number;
  discount: number;
  extraFee: number;
}

export const calculateNonCommissionFinancials = ({
  grossFare,
  taxesCommissionPct,
  aitTaxPct,
  clientPrice,
  discount,
  extraFee,
}: NonCommissionFinancialInputs) => {
  const {
    taxesCommissionAmount,
    aitTaxAmount,
    purchaseCost,
    profit,
    grossMargin,
  } = calculatePassengerFinancials({
    baseFare: grossFare,
    taxesCommission: taxesCommissionPct,
    taxesCommissionIsPercentage: true,
    aitTaxPct,
    commissionPct: 0,
    clientPrice,
    discount,
    extraFee,
  });

  return {
    taxesCommissionAmount,
    aitTaxAmount,
    purchaseCost,
    profit,
    grossMargin,
  };
};

export interface ReissueFinancialInputs {
  penalties: number;
  fareDifference: number;
  taxDifference: number;
  extraFee: number;
  discount: number;
}

export const calculateReissueFinancials = ({
  penalties,
  fareDifference,
  taxDifference,
  extraFee,
  discount,
}: ReissueFinancialInputs) => {
  const baseFare = roundMoney(penalties + fareDifference + taxDifference);
  const clientPrice = roundMoney(baseFare + extraFee - discount);
  const financials = calculatePassengerFinancials({
    baseFare,
    taxesCommission: 0,
    aitTaxPct: 0,
    commissionPct: 0,
    clientPrice,
    discount,
    extraFee,
    profitCalculation: "client-price-minus-cost",
  });

  return { baseFare, clientPrice, extraFee, discount, ...financials };
};

export interface PassengerFinancialRecord {
  baseFare?: number | null;
  taxesCommission?: number | null;
  aitTax?: number | null;
  calculatedCommission?: number | null;
  purchaseCost?: number | null;
  clientPrice?: number | null;
  discount?: number | null;
  extraFee?: number | null;
  profit?: number | null;
}

export const calculatePassengerRollups = (
  passengers: PassengerFinancialRecord[],
  taxesCommissionIsPercentage = false,
) =>
  passengers.reduce(
    (acc, passenger) => ({
      totalBaseFare: acc.totalBaseFare + (passenger.baseFare ?? 0),
      totalTaxesCommission:
        acc.totalTaxesCommission +
        (taxesCommissionIsPercentage
          ? percentageToAmount(
              passenger.baseFare ?? 0,
              passenger.taxesCommission ?? 0,
            )
          : (passenger.taxesCommission ?? 0)),
      totalAitTax:
        acc.totalAitTax +
        percentageToAmount(
          passenger.baseFare ?? 0,
          passenger.aitTax ?? 0,
        ),
      totalCommission:
        acc.totalCommission + (passenger.calculatedCommission ?? 0),
      totalPurchaseCost:
        acc.totalPurchaseCost + (passenger.purchaseCost ?? 0),
      totalClientPrice:
        acc.totalClientPrice + (passenger.clientPrice ?? 0),
      totalDiscount: acc.totalDiscount + (passenger.discount ?? 0),
      totalExtraFee: acc.totalExtraFee + (passenger.extraFee ?? 0),
      totalProfit: acc.totalProfit + (passenger.profit ?? 0),
    }),
    {
      totalBaseFare: 0,
      totalTaxesCommission: 0,
      totalAitTax: 0,
      totalCommission: 0,
      totalPurchaseCost: 0,
      totalClientPrice: 0,
      totalDiscount: 0,
      totalExtraFee: 0,
      totalProfit: 0,
    },
  );

export interface ReissuePassengerAmounts {
  penalties: number;
  fareDifference: number;
  taxDifference: number;
}

export const calculateReissueInvoiceFinancials = (
  passengers: ReissuePassengerAmounts[],
  extraFee: number,
  discount: number,
) => {
  const passengerFinancials = passengers.map((passenger, index) =>
    calculateReissueFinancials({
      ...passenger,
      extraFee: index === 0 ? extraFee : 0,
      discount: index === 0 ? discount : 0,
    }),
  );

  const totals = passengerFinancials.reduce(
    (totals, passenger) => ({
      totalPurchaseCost: totals.totalPurchaseCost + passenger.purchaseCost,
      totalClientPrice: totals.totalClientPrice + passenger.clientPrice,
      totalProfit: totals.totalProfit + passenger.profit,
    }),
    {
      totalPurchaseCost: 0,
      totalClientPrice: 0,
      totalProfit: 0,
    },
  );

  return { passengerFinancials, ...totals };
};

export interface HotelVisaFinancialInputs {
  bookingType: "Hotel" | "Visa";
  hotelServices: { costPrice: number; salePrice: number }[];
  hotelCost: number;
  hotelSale: number;
  nights: number;
  customerCount: number;
  visaCost: number;
  visaSale: number;
  discount: number;
  extraFee: number;
}

export const calculateHotelVisaFinancials = ({
  bookingType,
  hotelServices,
  hotelCost,
  hotelSale,
  nights,
  customerCount,
  visaCost,
  visaSale,
  discount,
  extraFee,
}: HotelVisaFinancialInputs) => {
  const serviceCost = hotelServices.reduce(
    (total, service) => total + service.costPrice,
    0,
  );
  const serviceSale = hotelServices.reduce(
    (total, service) => total + service.salePrice,
    0,
  );
  const hotelMultiplier = Math.max(1, nights) * Math.max(1, customerCount);
  const purchaseCost =
    bookingType === "Hotel"
      ? hotelCost * hotelMultiplier + serviceCost * Math.max(1, customerCount)
      : visaCost;
  const clientPrice =
    bookingType === "Hotel"
      ? hotelSale * hotelMultiplier + serviceSale * Math.max(1, customerCount)
      : visaSale;

  return {
    purchaseCost: roundMoney(purchaseCost),
    clientPrice: roundMoney(clientPrice),
    profit: roundMoney(clientPrice - purchaseCost + extraFee - discount),
  };
};

export interface TourPackageFinancialInputs {
  ticketSalePrice: number;
  ticketCostPrice: number;
  hotelSalePrice: number;
  hotelCostPrice: number;
  hotelNights: number;
  visaSalePrice: number;
  visaCostPrice: number;
  transportSalePrice: number;
  transportCostPrice: number;
  billingQty: number;
  discount: number;
  extraFee: number;
  agentCommission: number;
}

export const calculateTourPackageFinancials = ({
  ticketSalePrice,
  ticketCostPrice,
  hotelSalePrice,
  hotelCostPrice,
  hotelNights,
  visaSalePrice,
  visaCostPrice,
  transportSalePrice,
  transportCostPrice,
  billingQty,
  discount,
  extraFee,
  agentCommission,
}: TourPackageFinancialInputs) => {
  const nights = Math.max(1, hotelNights);
  const quantity = Math.max(1, Math.trunc(billingQty));
  const ticketProfit = roundMoney(ticketSalePrice - ticketCostPrice);
  const accommodationProfit = roundMoney(
    (hotelSalePrice - hotelCostPrice) * nights,
  );
  const visaProfit = roundMoney(visaSalePrice - visaCostPrice);
  const transportProfit = roundMoney(transportSalePrice - transportCostPrice);
  const packageRevenue = roundMoney(
    ticketSalePrice + hotelSalePrice * nights + visaSalePrice + transportSalePrice,
  );
  const packageCost = roundMoney(
    ticketCostPrice + hotelCostPrice * nights + visaCostPrice + transportCostPrice,
  );
  const billingSubtotal = roundMoney(packageRevenue * quantity);
  const billingTotalCost = roundMoney(packageCost * quantity);
  const billingNetTotal = roundMoney(billingSubtotal - discount + extraFee);
  const billingTotalProfit = roundMoney(
    billingNetTotal - billingTotalCost - agentCommission,
  );

  return {
    ticketProfit,
    accommodationProfit,
    visaProfit,
    transportProfit,
    packageRevenue,
    packageCost,
    billingQty: quantity,
    billingSubtotal,
    billingTotalCost,
    billingNetTotal,
    billingTotalProfit,
  };
};

type RefundAccountingTransaction = {
  amount: number;
  method?: string | null;
  bankChannel?: string | null;
};

export const calculateInvoiceRefundAccounting = ({
  totalClientPrice,
  totalProfit,
  payments,
  refunds,
}: {
  totalClientPrice: number | null;
  totalProfit: number | null;
  payments: RefundAccountingTransaction[];
  refunds: RefundAccountingTransaction[];
}) => {
  const refundedAmount = roundMoney(
    refunds.reduce((total, refund) => total + refund.amount, 0),
  );
  const netSales = roundMoney(
    Math.max((totalClientPrice ?? 0) - refundedAmount, 0),
  );
  const netProfit = roundMoney(
    Math.max((totalProfit ?? 0) - refundedAmount, 0),
  );
  const netReceived = roundMoney(
    Math.max(
      payments.reduce((total, payment) => total + payment.amount, 0) -
        refundedAmount,
      0,
    ),
  );
  const sumMethod = (
    transactions: RefundAccountingTransaction[],
    method: string,
    bankChannel?: string,
  ) =>
    transactions.reduce((total, transaction) => {
      if (transaction.method?.toUpperCase() !== method) return total;
      if (
        bankChannel &&
        !(transaction.bankChannel ?? "")
          .trim()
          .toUpperCase()
          .includes(bankChannel)
      ) {
        return total;
      }
      return total + transaction.amount;
    }, 0);
  const netByMethod = (method: string, bankChannel?: string) =>
    roundMoney(
      sumMethod(payments, method, bankChannel) -
        sumMethod(refunds, method, bankChannel),
    );

  return {
    totalClientPrice: netSales,
    totalProfit: netProfit,
    netReceived,
    dueAmount: roundMoney(netSales - netReceived),
    refundedAmount,
    cash: netByMethod("CASH"),
    bankBrac: netByMethod("BANK", "BRAC"),
    bankPubali: netByMethod("BANK", "PUBALI"),
    bankDbbl: netByMethod("BANK", "DBBL"),
  };
};

export const calculateRefundAdjustedTotals = (
  totalClientPrice: number | null,
  totalProfit: number | null,
  refunds: { amount: number }[],
) => {
  const { totalClientPrice: netSales, totalProfit: netProfit } =
    calculateInvoiceRefundAccounting({
      totalClientPrice,
      totalProfit,
      payments: [],
      refunds,
    });

  return { totalClientPrice: netSales, totalProfit: netProfit };
};

export const calculateRefundLedgerTotals = (amount: number) => ({
  totalClientPrice: amount,
  totalProfit: amount,
});

export const calculateInvoiceLedgerTotals = (
  invoices: {
    type: string;
    totalClientPrice?: number | null;
    totalProfit?: number | null;
    billing?: {
      netTotal?: number | null;
      totalProfit?: number | null;
    } | null;
  }[],
) =>
  invoices.reduce(
    (totals, invoice) => {
      if (invoice.type === "REFUND") {
        return totals;
      }

      return {
        sales:
          totals.sales +
          (invoice.totalClientPrice ?? invoice.billing?.netTotal ?? 0),
        profit:
          totals.profit +
          (invoice.totalProfit ?? invoice.billing?.totalProfit ?? 0),
      };
    },
    { sales: 0, profit: 0 },
  );
