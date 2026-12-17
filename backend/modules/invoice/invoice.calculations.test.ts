import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateHotelVisaFinancials,
  calculateNonCommissionFinancials,
  calculatePassengerFinancials,
  calculatePassengerRollups,
  calculateRefundAdjustedTotals,
  calculateRefundLedgerTotals,
  calculateReissueInvoiceFinancials,
  calculateTourPackageFinancials,
} from "./invoice.calculations.js";
import { buildPassengerRecord } from "./invoice.services.js";

test("non-commission preview matches saved passenger and invoice totals", () => {
  const preview = calculateNonCommissionFinancials({
    grossFare: 20_000,
    taxesCommissionPct: 5,
    aitTaxPct: 0.3,
    clientPrice: 22_000,
    discount: 300,
    extraFee: 400,
  });

  assert.equal(preview.taxesCommissionAmount, 1_000);
  assert.equal(preview.aitTaxAmount, 60);
  assert.equal(preview.purchaseCost, 21_060);
  assert.equal(preview.profit, 1_040);

  const savedPassenger = buildPassengerRecord(
    {
      paxName: "Test Passenger",
      pnr: "ABC123",
      baseFare: 20_000,
      taxesCommission: 5,
      aitTax: 0.3,
      commissionPct: 0,
      clientPrice: 22_000,
      discount: 300,
      extraFee: 400,
    },
    "non-commission",
  );
  const savedInvoiceTotals = calculatePassengerRollups([savedPassenger], true);

  assert.equal(savedPassenger.purchaseCost, preview.purchaseCost);
  assert.equal(savedPassenger.profit, preview.profit);
  assert.equal(savedInvoiceTotals.totalPurchaseCost, preview.purchaseCost);
  assert.equal(savedInvoiceTotals.totalProfit, preview.profit);
  assert.equal(savedInvoiceTotals.totalTaxesCommission, preview.taxesCommissionAmount);
  assert.equal(savedInvoiceTotals.totalAitTax, preview.aitTaxAmount);
});

test("air-ticket passenger preview and saved rollups use amount taxes and percentage AIT", () => {
  const preview = calculatePassengerFinancials({
    baseFare: 20_000,
    taxesCommission: 500,
    aitTaxPct: 0.3,
    commissionPct: 5,
    clientPrice: 22_000,
    discount: 300,
    extraFee: 400,
  });
  const savedPassenger = buildPassengerRecord({
    paxName: "Test Passenger",
    pnr: "AIR123",
    baseFare: 20_000,
    taxesCommission: 500,
    aitTax: 0.3,
    commissionPct: 5,
    clientPrice: 22_000,
    discount: 300,
    extraFee: 400,
  });
  const savedInvoiceTotals = calculatePassengerRollups([savedPassenger]);

  assert.equal(savedPassenger.purchaseCost, preview.purchaseCost);
  assert.equal(savedPassenger.profit, preview.profit);
  assert.equal(savedInvoiceTotals.totalTaxesCommission, 500);
  assert.equal(savedInvoiceTotals.totalAitTax, 60);
});

test("reissue profit is client price minus purchase cost without reapplying adjustments", () => {
  const preview = calculateReissueInvoiceFinancials(
    [{ penalties: 1_500, fareDifference: 3_000, taxDifference: 500 }],
    1_000,
    200,
  );
  const savedPassenger = buildPassengerRecord(
    {
      paxName: "Test Passenger",
      pnr: "REI123",
      baseFare: 0,
      clientPrice: 0,
      penalties: 1_500,
      fareDifference: 3_000,
      taxDifference: 500,
      extraFee: 1_000,
      discount: 200,
    },
    "reissue",
  );
  const savedInvoiceTotals = calculatePassengerRollups([savedPassenger]);

  assert.equal(preview.totalPurchaseCost, 5_000);
  assert.equal(preview.totalClientPrice, 5_800);
  assert.equal(preview.totalProfit, 800);
  assert.equal(savedPassenger.profit, 800);
  assert.equal(savedPassenger.purchaseCost, preview.passengerFinancials[0].purchaseCost);
  assert.equal(savedPassenger.clientPrice, preview.passengerFinancials[0].clientPrice);
  assert.equal(savedPassenger.profit, preview.passengerFinancials[0].profit);
  assert.equal(savedInvoiceTotals.totalPurchaseCost, 5_000);
  assert.equal(savedInvoiceTotals.totalClientPrice, 5_800);
  assert.equal(savedInvoiceTotals.totalProfit, 800);
});

test("hotel and visa booking calculations use their shared financial helper", () => {
  const hotel = calculateHotelVisaFinancials({
    bookingType: "Hotel",
    hotelServices: [
      { costPrice: 100, salePrice: 200 },
      { costPrice: 50, salePrice: 100 },
    ],
    hotelCost: 0,
    hotelSale: 0,
    nights: 2,
    customerCount: 2,
    visaCost: 0,
    visaSale: 0,
    discount: 0,
    extraFee: 0,
  });
  const visa = calculateHotelVisaFinancials({
    bookingType: "Visa",
    hotelServices: [],
    hotelCost: 0,
    hotelSale: 0,
    nights: 1,
    customerCount: 1,
    visaCost: 400,
    visaSale: 600,
    discount: 50,
    extraFee: 20,
  });

  assert.deepEqual(hotel, { purchaseCost: 600, clientPrice: 1_200, profit: 600 });
  assert.deepEqual(visa, { purchaseCost: 400, clientPrice: 600, profit: 170 });
});

test("tour-package billing totals derive from component prices and adjustments", () => {
  const result = calculateTourPackageFinancials({
    ticketSalePrice: 500,
    ticketCostPrice: 400,
    hotelSalePrice: 300,
    hotelCostPrice: 200,
    hotelNights: 2,
    visaSalePrice: 100,
    visaCostPrice: 50,
    transportSalePrice: 0,
    transportCostPrice: 0,
    billingQty: 2,
    discount: 100,
    extraFee: 20,
    agentCommission: 30,
  });

  assert.equal(result.packageRevenue, 1_200);
  assert.equal(result.packageCost, 850);
  assert.equal(result.billingSubtotal, 2_400);
  assert.equal(result.billingTotalCost, 1_700);
  assert.equal(result.billingNetTotal, 2_320);
  assert.equal(result.billingTotalProfit, 590);
});

test("refund adjustments use the centralized invoice ledger calculation", () => {
  assert.deepEqual(
    calculateRefundAdjustedTotals(1_000, 800, [{ amount: 250 }, { amount: 100 }]),
    { totalClientPrice: 650, totalProfit: 450 },
  );
  assert.deepEqual(calculateRefundLedgerTotals(250), {
    totalClientPrice: 250,
    totalProfit: 250,
  });
});
