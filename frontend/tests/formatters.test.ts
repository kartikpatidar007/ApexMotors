import { describe, expect, it } from 'vitest';
import {
  calculateEstimatedWeeklyPayment,
  computeSaleBalance,
  computeSalePaid,
  formatCurrency,
  formatEnumLabel,
  formatMileage,
} from '@/lib/formatters';
import { enquirySchema, reservationSchema, testDriveSchema } from '@/lib/validations';

describe('Frontend Formatters & Finance Estimator', () => {
  it('formats AUD currency and mileage cleanly', () => {
    expect(formatCurrency(118900)).toContain('118,900');
    expect(formatMileage(14200)).toBe('14,200 km');
    expect(formatEnumLabel('certified_pre_owned')).toBe('Certified Pre-Owned');
    expect(formatEnumLabel('four_wd')).toBe('4WD');
  });

  it('calculates realistic positive weekly repayments', () => {
    const weekly = calculateEstimatedWeeklyPayment(100000, 20000, 5, 7.5);
    expect(weekly).toBeGreaterThan(300);
    expect(weekly).toBeLessThan(450);
  });

  it('computes paid and remaining balance from linked payments when totalPaid is absent', () => {
    const sale = {
      status: 'completed' as const,
      netAmountDue: 92000,
      payments: [
        { amount: 30000, status: 'succeeded' as const, paymentType: 'balance_payment' as const },
        { amount: 62000, status: 'succeeded' as const, paymentType: 'balance_payment' as const },
      ],
    };
    expect(computeSalePaid(sale)).toBe(92000);
    expect(computeSaleBalance(sale)).toBe(0);
  });
});

describe('Customer Form Validation Schemas', () => {
  it('rejects invalid enquiry email or short message', () => {
    const bad = enquirySchema.safeParse({
      customerName: 'Alex',
      customerEmail: 'bad-email',
      customerPhone: '0412345678',
      preferredContact: 'phone',
      enquiryType: 'vehicle_enquiry',
      message: 'Hi',
    });
    expect(bad.success).toBe(false);
  });

  it('accepts valid test drive and reservation payloads', () => {
    const td = testDriveSchema.safeParse({
      customerName: 'Jordan Taylor',
      customerEmail: 'jordan@example.com',
      customerPhone: '+61 400 123 456',
      preferredDate: '2026-12-20',
      preferredTimeSlot: '10:30 AM',
      vehicleDocumentId: 'veh_123',
    });
    expect(td.success).toBe(true);

    const resv = reservationSchema.safeParse({
      customerName: 'Taylor Reed',
      customerEmail: 'taylor@example.com',
      customerPhone: '+61 400 123 456',
      vehicleDocumentId: 'veh_123',
    });
    expect(resv.success).toBe(true);
  });
});
