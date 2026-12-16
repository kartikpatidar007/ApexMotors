'use client';

import { useState } from 'react';
import { FinanceCalculator } from '@/components/vehicles/FinanceCalculator';
import { EnquiryForm } from '@/features/enquiries/EnquiryForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

export default function FinancingPage() {
  const [price, setPrice] = useState(85000);
  const [quoteText, setQuoteText] = useState('');

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Dealership Finance
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
          Transparent Repayments & Fast Pre-Assessment
        </h1>
        <p className="text-slate-600">
          Adjust your target vehicle price and deposit below, then send your personalised finance
          enquiry directly to our in-house business manager.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6 space-y-2">
              <Label htmlFor="fin-price">Target Vehicle Price (AUD)</Label>
              <Input
                id="fin-price"
                type="number"
                min={10000}
                step={1000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
              />
            </CardContent>
          </Card>
          <FinanceCalculator
            vehiclePrice={price}
            onApplyClick={(summary) => setQuoteText(summary)}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Request Finance Quote</CardTitle>
          </CardHeader>
          <CardContent>
            <EnquiryForm
              key={quoteText}
              defaultType="finance"
              defaultMessage={
                quoteText ||
                `I would like a tailored finance quote for a vehicle around $${price.toLocaleString()}.`
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
