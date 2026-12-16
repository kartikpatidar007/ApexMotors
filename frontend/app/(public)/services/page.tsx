import type { Metadata } from 'next';
import Link from 'next/link';
import { Calculator, Car, Lock, RefreshCw, ShieldCheck, Truck, Wrench } from 'lucide-react';
import { buildCanonicalUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Dealership Services | Apex Motors',
  description:
    '150-point workshop inspection, tailored vehicle finance, fair trade-in appraisals, refundable online holds, and enclosed Australia-wide delivery.',
  alternates: { canonical: buildCanonicalUrl('/services') },
};

const SERVICES = [
  {
    icon: ShieldCheck,
    title: '150-Point Mechanical & PPSR Certification',
    desc: 'Every vehicle undergoes full diagnostic scanning, mechanical inspection, paint depth verification, and PPSR clear-title certification before entering our showroom.',
  },
  {
    icon: Lock,
    title: '48-Hour Refundable Online Hold',
    desc: 'Place a $500 refundable Stripe deposit from anywhere to take a vehicle off the market while you inspect, test drive, or finalise finance.',
  },
  {
    icon: Calculator,
    title: 'Tailored Consumer & Business Finance',
    desc: 'Compare weekly repayments online and receive personalised chattel mortgage or consumer loan quotes through our in-house finance team.',
  },
  {
    icon: RefreshCw,
    title: 'Same-Day Trade-In Appraisals',
    desc: 'Upgrade seamlessly by trading in your current car with transparent market valuation applied directly toward your changeover balance.',
  },
  {
    icon: Wrench,
    title: 'Paint Correction & Ceramic Protection',
    desc: 'In-house detailing bay offering multi-stage paint correction, interior leather protection, and hydrophobic ceramic coatings prior to handover.',
  },
  {
    icon: Truck,
    title: 'Enclosed Interstate Delivery',
    desc: 'Buying from Melbourne, Brisbane, Adelaide, or Perth? We arrange insured open or enclosed carrier delivery directly to your door.',
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="max-w-3xl space-y-3">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          End-to-End Ownership Support
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
          Dealership Services Built for Modern Buyers
        </h1>
        <p className="text-lg text-slate-600">
          From independent workshop preparation to trade-in valuations and interstate transport,
          everything happens under one accountable dealership roof.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((svc) => (
          <div
            key={svc.title}
            className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs space-y-4"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <svc.icon className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-950">{svc.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{svc.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-slate-950 p-8 sm:p-10 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <Car className="h-4 w-4" />
            Ready to Explore?
          </div>
          <h2 className="text-2xl font-bold">Browse Our Certified Showroom Stock</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/vehicles"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-500"
          >
            View Vehicles
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-700 px-6 text-sm font-bold text-white hover:bg-slate-800"
          >
            Speak With Concierge
          </Link>
        </div>
      </div>
    </div>
  );
}
