import type { Payment, Sale } from '@/types/dealership';

type MinimalSaleForPaid = {
  totalPaid?: number;
  payments?: Array<Pick<Payment, 'amount' | 'status' | 'paymentType'>>;
};

export function computeSalePaid(sale: MinimalSaleForPaid): number {
  if (typeof sale.totalPaid === 'number') return sale.totalPaid;
  if (!Array.isArray(sale.payments)) return 0;
  const sum = sale.payments
    .filter((p) => p.status === 'succeeded')
    .reduce(
      (acc, p) =>
        p.paymentType === 'refund'
          ? acc - Number(p.amount || 0)
          : acc + Number(p.amount || 0),
      0
    );
  return Math.round(sum * 100) / 100;
}

export function computeSaleBalance(
  sale: Pick<Sale, 'status' | 'netAmountDue' | 'totalPaid' | 'remainingBalance'> &
    MinimalSaleForPaid
): number {
  if (sale.status === 'cancelled') return 0;
  if (typeof sale.remainingBalance === 'number') return sale.remainingBalance;
  const paid = computeSalePaid(sale);
  return Math.max(0, Math.round((Number(sale.netAmountDue || 0) - paid) * 100) / 100);
}

export function formatCurrency(
  amount: number | string | null | undefined,
  currency = 'AUD'
): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '$0';
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatCurrencyExact(
  amount: number | string | null | undefined,
  currency = 'AUD'
): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '$0.00';
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatMileage(km: number | string | null | undefined): string {
  const num = Number(km ?? 0);
  if (!Number.isFinite(num)) return '0 km';
  return `${new Intl.NumberFormat('en-AU').format(num)} km`;
}

export function formatEnumLabel(value: string | null | undefined): string {
  if (!value) return '';
  const overrides: Record<string, string> = {
    suv: 'SUV',
    fwd: 'FWD',
    rwd: 'RWD',
    awd: 'AWD',
    four_wd: '4WD',
    dct: 'DCT',
    cvt: 'CVT',
    plug_in_hybrid: 'Plug-in Hybrid',
    certified_pre_owned: 'Certified Pre-Owned',
    in_prep: 'In Prep',
    pending_payment: 'Pending Payment',
    converted_to_sale: 'Converted to Sale',
    no_show: 'No Show',
    sales_manager: 'Sales Manager',
    inventory_manager: 'Inventory Manager',
  };
  if (overrides[value]) return overrides[value];
  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function calculateEstimatedWeeklyPayment(
  vehiclePrice: number,
  depositAmount: number,
  termYears: number,
  annualRatePercent: number
): number {
  const principal = Math.max(0, vehiclePrice - depositAmount);
  if (principal <= 0) return 0;
  const totalWeeks = Math.max(1, termYears * 52);
  const weeklyRate = annualRatePercent / 100 / 52;
  if (weeklyRate <= 0) {
    return Math.round(principal / totalWeeks);
  }
  const payment =
    (principal * (weeklyRate * Math.pow(1 + weeklyRate, totalWeeks))) /
    (Math.pow(1 + weeklyRate, totalWeeks) - 1);
  return Math.round(payment);
}
