'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, CreditCard, Loader2, ShieldCheck } from 'lucide-react';
import { confirmDemoReservation, fetchReservationStatus } from '@/services/api';
import { formatCurrency } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function ReservationStatusInner() {
  const searchParams = useSearchParams();
  const code = searchParams.get('code') || '';
  const isDemo = searchParams.get('demo') === '1';

  const [reservation, setReservation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = async () => {
    if (!code) {
      setError('Missing reservation code.');
      setLoading(false);
      return;
    }
    try {
      const res = await fetchReservationStatus(code);
      setReservation(res.data);
    } catch (err: any) {
      setError(err?.message || 'Reservation not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const handleDemoConfirm = async () => {
    setConfirming(true);
    setError(null);
    try {
      await confirmDemoReservation(code);
      await loadStatus();
    } catch (err: any) {
      setError(err?.message || 'Could not confirm demo deposit.');
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error || !reservation) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Reservation Lookup</h1>
        <p className="text-sm text-red-600">{error || 'Unable to load reservation'}</p>
        <Link href="/vehicles" className="text-sm font-semibold text-emerald-700 underline">
          Return to Showroom
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <Card>
        <CardHeader className="text-center space-y-2">
          {reservation.status === 'active' ? (
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          ) : (
            <CreditCard className="mx-auto h-12 w-12 text-amber-600" />
          )}
          <CardTitle className="text-2xl">
            {reservation.status === 'active'
              ? 'Vehicle Hold Confirmed!'
              : 'Complete Your Reservation Deposit'}
          </CardTitle>
          <p className="text-sm text-slate-500 font-mono">
            Code: {reservation.reservationCode}
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Customer</span>
              <span className="font-semibold">{reservation.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Vehicle</span>
              <span className="font-semibold">{reservation.vehicle?.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Deposit Amount</span>
              <span className="font-bold text-emerald-700">
                {formatCurrency(reservation.depositAmount, reservation.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Hold Status</span>
              <span className="font-bold uppercase text-xs px-2 py-0.5 rounded-full bg-slate-200">
                {reservation.status}
              </span>
            </div>
          </div>

          {reservation.status === 'pending_payment' && isDemo && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
              <p className="text-xs text-amber-900">
                <strong>Stripe Sandbox / Local Mode:</strong> No live <code>STRIPE_SECRET_KEY</code>{' '}
                is configured on the backend, so you can simulate the Stripe checkout completion
                transaction right here.
              </p>
              <Button
                variant="primary"
                className="w-full"
                onClick={handleDemoConfirm}
                disabled={confirming}
              >
                {confirming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                Confirm Refundable Hold ({formatCurrency(reservation.depositAmount)})
              </Button>
            </div>
          )}

          <div className="flex justify-center gap-4">
            <Link
              href={
                reservation.vehicle?.slug
                  ? `/vehicles/${reservation.vehicle.slug}`
                  : '/vehicles'
              }
              className="text-sm font-semibold text-emerald-700 hover:underline"
            >
              View Vehicle Page
            </Link>
            <Link href="/vehicles" className="text-sm font-semibold text-slate-600 hover:underline">
              Browse Showroom
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ReservationStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <ReservationStatusInner />
    </Suspense>
  );
}
