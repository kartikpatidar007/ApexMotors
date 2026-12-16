'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, GitCompare, Trash2, X } from 'lucide-react';
import { useCompare } from '@/features/vehicles/CompareContext';
import { formatCurrency, formatEnumLabel, formatMileage } from '@/lib/formatters';
import { Button } from '@/components/ui/button';

export default function CompareVehiclesPage() {
  const { items, toggleCompare, clearCompare } = useCompare();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <GitCompare className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="text-3xl font-extrabold text-slate-950">Compare Showroom Vehicles</h1>
        <p className="text-slate-600">
          Select up to 3 vehicles from our showroom using the &ldquo;Compare&rdquo; button on any
          listing card or vehicle page.
        </p>
        <Link
          href="/vehicles"
          className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700"
        >
          Browse Showroom Vehicles
        </Link>
      </div>
    );
  }

  const rows = [
    { label: 'Asking Price', render: (v: any) => formatCurrency(v.price) },
    { label: 'Year', render: (v: any) => String(v.year) },
    { label: 'Odometer', render: (v: any) => formatMileage(v.mileage) },
    { label: 'Make & Model', render: (v: any) => `${v.make} ${v.model}` },
    { label: 'Trim', render: (v: any) => v.trim || '—' },
    { label: 'Body Type', render: (v: any) => formatEnumLabel(v.bodyType) },
    { label: 'Fuel Type', render: (v: any) => formatEnumLabel(v.fuelType) },
    { label: 'Transmission', render: (v: any) => formatEnumLabel(v.transmission) },
    { label: 'Drivetrain', render: (v: any) => formatEnumLabel(v.drivetrain || 'awd') },
    { label: 'Engine', render: (v: any) => v.engine || '—' },
    { label: 'Horsepower', render: (v: any) => (v.horsepower ? `${v.horsepower} hp` : '—') },
    { label: 'Condition', render: (v: any) => formatEnumLabel(v.condition) },
    { label: 'Status', render: (v: any) => formatEnumLabel(v.status) },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/vehicles"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Showroom
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
            Side-by-Side Vehicle Comparison
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={clearCompare}>
          <Trash2 className="h-4 w-4" />
          Clear All
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              <th className="w-44 p-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                Specification
              </th>
              {items.map((v) => (
                <th key={v.documentId} className="p-4 align-top">
                  <div className="space-y-3">
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
                      <Image
                        src={
                          v.primaryImageUrl ||
                          'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=80'
                        }
                        alt={v.title}
                        fill
                        sizes="320px"
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => toggleCompare(v)}
                        aria-label={`Remove ${v.title}`}
                        className="absolute right-2 top-2 rounded-full bg-slate-950/75 p-1 text-white hover:bg-slate-950 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div>
                      <Link
                        href={`/vehicles/${v.slug}`}
                        className="font-bold text-slate-950 hover:text-emerald-700"
                      >
                        {v.title}
                      </Link>
                      <p className="text-xs font-mono text-slate-500">{v.stockNumber}</p>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-slate-50/60">
                <td className="p-4 font-semibold text-slate-600">{row.label}</td>
                {items.map((v) => (
                  <td key={v.documentId} className="p-4 font-medium text-slate-900">
                    {row.render(v)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="p-4 font-semibold text-slate-600">Action</td>
              {items.map((v) => (
                <td key={v.documentId} className="p-4">
                  <Link
                    href={`/vehicles/${v.slug}`}
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    View Vehicle
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
