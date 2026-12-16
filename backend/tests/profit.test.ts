import { describe, expect, it } from 'vitest';
import {
  calculateDaysInStock,
  calculateSaleSummary,
  calculateVehicleProfit,
  sumVehicleExpenses,
  toMoney,
} from '../src/utils/profit';
import { sanitizeVehicleForPublic } from '../src/utils/sanitize';

describe('Dealership Profit & Financial Calculations', () => {
  it('sums active vehicle expenses while ignoring cancelled ones', () => {
    const total = sumVehicleExpenses([
      { amount: 450, status: 'paid' },
      { amount: '1250.50', status: 'approved' },
      { amount: 9999, status: 'cancelled' },
    ]);
    expect(total).toBe(1700.5);
  });

  it('computes projected and realized vehicle-level gross profit and margin', () => {
    const result = calculateVehicleProfit({
      askingPrice: 94900,
      salePrice: 93500,
      acquisitionCost: 82000,
      expenses: [
        { amount: 1100, status: 'paid' },
        { amount: 950, status: 'paid' },
      ],
      acquisitionDate: '2026-10-12',
      saleDate: '2026-11-18',
    });

    expect(result.acquisitionCost).toBe(82000);
    expect(result.totalExpenses).toBe(2050);
    expect(result.totalCostBasis).toBe(84050);
    expect(result.grossProfit).toBe(9450);
    expect(result.profitMarginPercent).toBe(10.11);
    expect(result.daysInStock).toBe(37);
  });

  it('computes transactional sale summary with discounts, fees, trade-in, and deposit', () => {
    const summary = calculateSaleSummary({
      salePrice: 100000,
      discountAmount: 2000,
      feesAndTaxes: 3500,
      tradeInAllowance: 15000,
      depositApplied: 500,
      acquisitionCost: 84000,
      expenses: [{ amount: 2000, status: 'approved' }],
    });

    expect(summary.netSalePrice).toBe(98000);
    expect(summary.netAmountDue).toBe(86000); // 98000 + 3500 - 15000 - 500
    expect(summary.acquisitionCostSnapshot).toBe(84000);
    expect(summary.totalExpensesSnapshot).toBe(2000);
    expect(summary.grossProfit).toBe(12000); // 98000 - 86000
    expect(summary.profitMarginPercent).toBe(12.24);
  });

  it('strips sensitive acquisition and expense fields from public vehicle payloads', () => {
    const sanitized = sanitizeVehicleForPublic({
      documentId: 'veh_1',
      title: '2023 Porsche Macan S',
      price: '118900',
      status: 'available',
      acquisitionCost: 103500,
      acquisitionSource: 'Private Purchase',
      acquisitionNotes: 'Confidential margin',
      reconditioningBudget: 2500,
      expenses: [{ amount: 1200 }],
      sale: { id: 1 },
    });

    expect(sanitized.price).toBe(118900);
    expect(sanitized.isAvailableForReservation).toBe(true);
    expect((sanitized as any).acquisitionCost).toBeUndefined();
    expect((sanitized as any).acquisitionSource).toBeUndefined();
    expect((sanitized as any).acquisitionNotes).toBeUndefined();
    expect((sanitized as any).expenses).toBeUndefined();
    expect((sanitized as any).sale).toBeUndefined();
  });

  it('handles nullish or invalid monetary inputs safely', () => {
    expect(toMoney(null)).toBe(0);
    expect(toMoney('not-a-number')).toBe(0);
    expect(calculateDaysInStock(null)).toBeNull();
  });
});
