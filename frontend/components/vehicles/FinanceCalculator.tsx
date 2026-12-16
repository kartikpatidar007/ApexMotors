'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { calculateEstimatedWeeklyPayment, formatCurrency } from '@/lib/formatters';

interface FinanceCalculatorProps {
  vehiclePrice: number;
  onApplyClick?: (summary: string) => void;
}

export function FinanceCalculator({ vehiclePrice, onApplyClick }: FinanceCalculatorProps) {
  const [depositPercent, setDepositPercent] = useState(15);
  const [termYears, setTermYears] = useState(5);
  const [interestRate, setInterestRate] = useState(7.49);

  const depositAmount = Math.round((vehiclePrice * depositPercent) / 100);
  const amountFinanced = Math.max(0, vehiclePrice - depositAmount);
  const weeklyPayment = calculateEstimatedWeeklyPayment(
    vehiclePrice,
    depositAmount,
    termYears,
    interestRate
  );

  return (
    <Card className="border-slate-200 bg-slate-50/70">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calculator className="h-4 w-4 text-emerald-600" />
          Indicative Finance Estimator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-xl bg-white p-4 border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Estimated Weekly Repayment</p>
            <p className="text-3xl font-extrabold text-slate-950">
              {formatCurrency(weeklyPayment)}
              <span className="text-sm font-medium text-slate-500"> / wk</span>
            </p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p>Financed: {formatCurrency(amountFinanced)}</p>
            <p>{interestRate.toFixed(2)}% p.a. indicative</p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <div className="flex justify-between font-medium text-slate-700 mb-1">
              <span>Deposit ({depositPercent}%)</span>
              <span>{formatCurrency(depositAmount)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              step={5}
              value={depositPercent}
              onChange={(e) => setDepositPercent(Number(e.target.value))}
              suppressHydrationWarning
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Loan Term</label>
              <select
                value={termYears}
                onChange={(e) => setTermYears(Number(e.target.value))}
                suppressHydrationWarning
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                {[3, 4, 5, 6, 7].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr} Years
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Comparison Rate (%)
              </label>
              <input
                type="number"
                step="0.25"
                min={3}
                max={18}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value) || 7.49)}
                suppressHydrationWarning
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {onApplyClick && (
          <button
            type="button"
            suppressHydrationWarning
            onClick={() =>
              onApplyClick(
                `Finance quote request: ${termYears} yrs, ${depositPercent}% deposit (${formatCurrency(
                  depositAmount
                )}), est. ${formatCurrency(weeklyPayment)}/wk.`
              )
            }
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Request Personalised Finance Quote
          </button>
        )}

        <p className="text-[11px] text-slate-500 leading-relaxed">
          * Indicative estimate only. Final rate and terms are subject to credit assessment.
        </p>
      </CardContent>
    </Card>
  );
}
