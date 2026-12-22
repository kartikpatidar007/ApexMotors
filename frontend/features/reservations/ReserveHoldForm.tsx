'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Lock } from 'lucide-react';
import { reservationSchema, type ReservationFormValues } from '@/lib/validations';
import { initiateReservationCheckout } from '@/services/api';
import { formatCurrency } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { isTurnstileClientEnabled, TurnstileWidget } from '@/components/ui/TurnstileWidget';

export function ReserveHoldForm({
  vehicleDocumentId,
  vehicleTitle,
  depositAmount,
}: {
  vehicleDocumentId: string;
  vehicleTitle: string;
  depositAmount: number;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: { vehicleDocumentId },
  });

  const onSubmit = async (values: ReservationFormValues) => {
    setServerError(null);
    if (isTurnstileClientEnabled() && !turnstileToken) {
      setServerError('Please complete the security verification check.');
      return;
    }
    try {
      const res = await initiateReservationCheckout({ ...values, turnstileToken });
      if (res.data.checkoutUrl) {
        window.location.href = res.data.checkoutUrl;
      }
    } catch (err: any) {
      setServerError(err?.message || 'Unable to start reservation checkout.');
      setCaptchaResetKey((k) => k + 1);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-700">
        <p className="font-semibold text-slate-900">
          48-Hour Exclusive Hold — {formatCurrency(depositAmount)} Refundable Deposit
        </p>
        <p className="mt-1 text-xs text-slate-600">
          Reserves <strong>{vehicleTitle}</strong> immediately upon deposit confirmation. Applied
          toward purchase price or refunded 100% if you do not proceed.
        </p>
      </div>

      {serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="res-name">Full Name</Label>
        <Input id="res-name" placeholder="Taylor Reed" {...register('customerName')} />
        {errors.customerName && (
          <p className="text-xs text-red-600">{errors.customerName.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="res-email">Email Address</Label>
          <Input id="res-email" type="email" placeholder="taylor@example.com" {...register('customerEmail')} />
          {errors.customerEmail && (
            <p className="text-xs text-red-600">{errors.customerEmail.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="res-phone">Mobile Phone</Label>
          <Input id="res-phone" placeholder="+61 400 000 000" {...register('customerPhone')} />
          {errors.customerPhone && (
            <p className="text-xs text-red-600">{errors.customerPhone.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="res-notes">Notes (Optional)</Label>
        <Textarea
          id="res-notes"
          placeholder="Preferred inspection day or trade-in mention..."
          {...register('notes')}
        />
      </div>

      <TurnstileWidget onVerify={setTurnstileToken} resetKey={captchaResetKey} />

      <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Lock className="h-4 w-4" />
        )}
        Proceed to Stripe Hold ({formatCurrency(depositAmount)})
      </Button>
    </form>
  );
}
