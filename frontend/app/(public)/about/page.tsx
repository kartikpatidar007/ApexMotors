import Link from 'next/link';
import { CheckCircle2, ShieldCheck, Wrench } from 'lucide-react';

export default function AboutPage() {
  const checkpoints = [
    'Full PPSR clear title, finance encumbrance & write-off check',
    'Verified factory logbook & authorized service history audit',
    'ECU diagnostic scan across engine, transmission & ADAS modules',
    'Paint thickness gauge measurement on every body panel',
    'Brake pad, rotor, suspension & tyre tread depth certification',
    'EV / Hybrid high-voltage battery State-of-Health report',
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-4 max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
          <ShieldCheck className="h-4 w-4" />
          Our 150-Point Standard
        </span>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
          Why Every Vehicle at Apex Motors Is Company-Owned
        </h1>
        <p className="text-lg text-slate-600 leading-relaxed">
          Unlike open classifieds or unvetted consignments, we purchase every vehicle directly,
          invest in full mechanical reconditioning, and document every cost and inspection item
          before offering it to our customers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-4">
          <Wrench className="h-8 w-8 text-emerald-600" />
          <h2 className="text-xl font-bold text-slate-950">What We Inspect</h2>
          <ul className="space-y-3">
            {checkpoints.map((c) => (
              <li key={c} className="flex items-start gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-slate-950 text-white p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <h2 className="text-2xl font-bold">Ready to Experience the Showroom?</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Browse our live company-owned stock, book a test drive in 30 seconds, or secure an
              exclusive 48-hour hold online.
            </p>
          </div>
          <Link
            href="/vehicles"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-500 transition-colors"
          >
            Browse Showroom Inventory
          </Link>
        </div>
      </div>
    </div>
  );
}
