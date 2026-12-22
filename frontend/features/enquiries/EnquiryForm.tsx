'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { enquirySchema, type EnquiryFormValues } from '@/lib/validations';
import { submitPublicEnquiry } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { isTurnstileClientEnabled, TurnstileWidget } from '@/components/ui/TurnstileWidget';

interface EnquiryFormProps {
  vehicleDocumentId?: string;
  vehicleTitle?: string;
  defaultType?: 'vehicle_enquiry' | 'finance' | 'trade_in' | 'general';
  defaultMessage?: string;
}

export function EnquiryForm({
  vehicleDocumentId,
  vehicleTitle,
  defaultType = vehicleDocumentId ? 'vehicle_enquiry' : 'general',
  defaultMessage = '',
}: EnquiryFormProps) {
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      preferredContact: 'phone',
      enquiryType: defaultType,
      vehicleDocumentId,
      message:
        defaultMessage ||
        (vehicleTitle
          ? `Hi team, I would like more information about the ${vehicleTitle}.`
          : ''),
    },
  });

  const onSubmit = async (values: EnquiryFormValues) => {
    setServerError(null);
    if (isTurnstileClientEnabled() && !turnstileToken) {
      setServerError('Please complete the security verification check.');
      return;
    }
    try {
      const res = await submitPublicEnquiry({ ...values, turnstileToken });
      setSubmittedRef(res.data.referenceCode);
      setTurnstileToken(null);
      setCaptchaResetKey((k) => k + 1);
      reset();
    } catch (err: any) {
      setServerError(err?.message || 'Unable to submit enquiry. Please try again.');
      setCaptchaResetKey((k) => k + 1);
    }
  };

  if (submittedRef) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h4 className="text-lg font-bold text-slate-900">Enquiry Received</h4>
        <p className="text-sm text-slate-600">
          Reference Code: <span className="font-mono font-bold">{submittedRef}</span>
        </p>
        <p className="text-xs text-slate-500">
          Our specialist team will reach out shortly via your preferred contact method.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-2"
          onClick={() => setSubmittedRef(null)}
        >
          Send Another Enquiry
        </Button>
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
          <Label htmlFor="enq-name">Full Name</Label>
          <Input id="enq-name" placeholder="Alex Morgan" {...register('customerName')} />
          {errors.customerName && (
            <p className="text-xs text-red-600">{errors.customerName.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="enq-phone">Phone Number</Label>
          <Input id="enq-phone" placeholder="+61 400 000 000" {...register('customerPhone')} />
          {errors.customerPhone && (
            <p className="text-xs text-red-600">{errors.customerPhone.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="enq-email">Email Address</Label>
        <Input
          id="enq-email"
          type="email"
          placeholder="alex@example.com"
          {...register('customerEmail')}
        />
        {errors.customerEmail && (
          <p className="text-xs text-red-600">{errors.customerEmail.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="enq-type">Enquiry Topic</Label>
          <Select id="enq-type" {...register('enquiryType')}>
            <option value="vehicle_enquiry">Vehicle Availability & Specs</option>
            <option value="finance">Finance & Repayments</option>
            <option value="trade_in">Trade-In Valuation</option>
            <option value="general">General Question</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="enq-contact">Preferred Contact</Label>
          <Select id="enq-contact" {...register('preferredContact')}>
            <option value="phone">Phone Call</option>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="enq-msg">Message</Label>
        <Textarea
          id="enq-msg"
          placeholder="Ask about service history, trade-in, or finance options..."
          {...register('message')}
        />
        {errors.message && <p className="text-xs text-red-600">{errors.message.message}</p>}
      </div>

      <TurnstileWidget onVerify={setTurnstileToken} resetKey={captchaResetKey} />

      <Button type="submit" variant="primary" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Send Enquiry
      </Button>
    </form>
  );
}
