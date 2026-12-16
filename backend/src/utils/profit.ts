export interface ExpenseInput {
  amount?: number | string | null;
  status?: string | null;
}

export interface VehicleProfitInput {
  askingPrice: number | string;
  salePrice?: number | string | null;
  acquisitionCost: number | string;
  expenses?: ExpenseInput[];
  acquisitionDate?: string | Date | null;
  saleDate?: string | Date | null;
}

export interface VehicleProfitResult {
  acquisitionCost: number;
  totalExpenses: number;
  totalCostBasis: number;
  revenueBasis: number;
  grossProfit: number;
  profitMarginPercent: number;
  daysInStock: number | null;
}

export interface SaleFinancialInput {
  salePrice: number | string;
  discountAmount?: number | string | null;
  tradeInAllowance?: number | string | null;
  feesAndTaxes?: number | string | null;
  depositApplied?: number | string | null;
  acquisitionCost?: number | string | null;
  expenses?: ExpenseInput[];
}

export interface SaleFinancialSummary {
  salePrice: number;
  discountAmount: number;
  tradeInAllowance: number;
  feesAndTaxes: number;
  depositApplied: number;
  netSalePrice: number;
  netAmountDue: number;
  acquisitionCostSnapshot: number;
  totalExpensesSnapshot: number;
  grossProfit: number;
  profitMarginPercent: number;
}

export function toMoney(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = typeof value === 'string' ? Number.parseFloat(value) : Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100) / 100;
}

export function sumVehicleExpenses(expenses: ExpenseInput[] = []): number {
  const total = expenses
    .filter((exp) => exp.status !== 'cancelled')
    .reduce((acc, exp) => acc + toMoney(exp.amount), 0);
  return Math.round(total * 100) / 100;
}

export function calculateDaysInStock(
  acquisitionDate?: string | Date | null,
  endDate?: string | Date | null
): number | null {
  if (!acquisitionDate) return null;
  const start = new Date(acquisitionDate);
  const end = endDate ? new Date(endDate) : new Date();
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const diffMs = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function calculateVehicleProfit(input: VehicleProfitInput): VehicleProfitResult {
  const acquisitionCost = toMoney(input.acquisitionCost);
  const totalExpenses = sumVehicleExpenses(input.expenses ?? []);
  const totalCostBasis = toMoney(acquisitionCost + totalExpenses);
  const revenueBasis =
    input.salePrice !== undefined && input.salePrice !== null && toMoney(input.salePrice) > 0
      ? toMoney(input.salePrice)
      : toMoney(input.askingPrice);
  const grossProfit = toMoney(revenueBasis - totalCostBasis);
  const profitMarginPercent =
    revenueBasis > 0 ? Math.round((grossProfit / revenueBasis) * 10000) / 100 : 0;

  return {
    acquisitionCost,
    totalExpenses,
    totalCostBasis,
    revenueBasis,
    grossProfit,
    profitMarginPercent,
    daysInStock: calculateDaysInStock(input.acquisitionDate, input.saleDate),
  };
}

export function calculateSaleSummary(input: SaleFinancialInput): SaleFinancialSummary {
  const salePrice = toMoney(input.salePrice);
  const discountAmount = toMoney(input.discountAmount);
  const tradeInAllowance = toMoney(input.tradeInAllowance);
  const feesAndTaxes = toMoney(input.feesAndTaxes);
  const depositApplied = toMoney(input.depositApplied);

  // Net vehicle revenue after discount (excluding government fees/taxes pass-through)
  const netSalePrice = toMoney(Math.max(0, salePrice - discountAmount));
  const netAmountDue = toMoney(
    Math.max(0, netSalePrice + feesAndTaxes - tradeInAllowance - depositApplied)
  );

  const acquisitionCostSnapshot = toMoney(input.acquisitionCost);
  const totalExpensesSnapshot = sumVehicleExpenses(input.expenses ?? []);
  const grossProfit = toMoney(netSalePrice - (acquisitionCostSnapshot + totalExpensesSnapshot));
  const profitMarginPercent =
    netSalePrice > 0 ? Math.round((grossProfit / netSalePrice) * 10000) / 100 : 0;

  return {
    salePrice,
    discountAmount,
    tradeInAllowance,
    feesAndTaxes,
    depositApplied,
    netSalePrice,
    netAmountDue,
    acquisitionCostSnapshot,
    totalExpensesSnapshot,
    grossProfit,
    profitMarginPercent,
  };
}
