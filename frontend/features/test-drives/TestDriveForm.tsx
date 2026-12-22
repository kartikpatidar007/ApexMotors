'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarCheck2, Loader2 } from 'lucide-react';
import { testDriveSchema, type TestDriveFormValues } from '@/lib/validations';
import { bookPublicTestDrive } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { isTurnstileClientEnabled, TurnstileWidget } from '@/components/ui/TurnstileWidget';

const TIME_SLOTS = [
  '09:30 AM',
  '10:30 AM',
  '11:30 AM',
  '01:30 PM',
  '02:30 PM',
  '03:30 PM',
  '04:30 PM',
];

export function TestDriveForm({
  vehicleDocumentId,
  vehicleTitle,
}: {
  vehicleDocumentId: string;
  vehicleTitle: string;
}) {
  const [bookingCode, setBookingCode] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TestDriveFormValues>({
    resolver: zodResolver(testDriveSchema),
    defaultValues: {
      vehicleDocumentId,
      preferredDate: tomorrow,
      preferredTimeSlot: '10:30 AM',
    },
  });

  const onSubmit = async (values: TestDriveFormValues) => {
    setServerError(null);
    if (isTurnstileClientEnabled() && !turnstileToken) {
      setServerError('Please complete the security verification check.');
      return;
    }
    try {
      const res = await bookPublicTestDrive({ ...values, turnstileToken });
      setBookingCode(res.data.bookingCode);
      setTurnstileToken(null);
      setCaptchaResetKey((k) => k + 1);
    } catch (err: any) {
      setServerError(err?.message || 'Unable to book test drive.');
      setCaptchaResetKey((k) => k + 1);
    }
  };

  if (bookingCode) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
        <CalendarCheck2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h4 className="text-lg font-bold text-slate-900">Test Drive Requested</h4>
        <p className="text-sm text-slate-600">
          Booking Code: <span className="font-mono font-bold">{bookingCode}</span>
        </p>
        <p className="text-xs text-slate-500">
          We will prepare the {vehicleTitle} at our Burwood showroom and send confirmation shortly.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="td-name">Full Name</Label>
          <Input id="td-name" placeholder="Jordan Taylor" {...register('customerName')} />
          {errors.customerName && (
            <p className="text-xs text-red-600">{errors.customerName.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="td-phone">Mobile Phone</Label>
          <Input id="td-phone" placeholder="+61 400 000 000" {...register('customerPhone')} />
          {errors.customerPhone && (
            <p className="text-xs text-red-600">{errors.customerPhone.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="td-email">Email Address</Label>
        <Input id="td-email" type="email" placeholder="jordan@example.com" {...register('customerEmail')} />
        {errors.customerEmail && (
          <p className="text-xs text-red-600">{errors.customerEmail.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="td-date">Preferred Date</Label>
          <Input id="td-date" type="date" min={tomorrow} {...register('preferredDate')} />
          {errors.preferredDate && (
            <p className="text-xs text-red-600">{errors.preferredDate.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="td-slot">Time Slot</Label>
          <Select id="td-slot" {...register('preferredTimeSlot')}>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="td-notes">Additional Notes (Optional)</Label>
        <Textarea id="td-notes" placeholder="Any requests before you arrive?" {...register('notes')} />
      </div>

      <TurnstileWidget onVerify={setTurnstileToken} resetKey={captchaResetKey} />

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Book Showroom Test Drive
      </Button>
    </form>
  );
}
