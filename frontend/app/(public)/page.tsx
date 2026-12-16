import Link from 'next/link';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Lock,
  Search,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import { fetchPublicCms, fetchPublicVehicles } from '@/services/api';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import type { CmsArticle, HomePageContent, Vehicle } from '@/types/dealership';

export const dynamic = 'force-dynamic';

const ICON_MAP: Record<string, any> = {
  ShieldCheck,
  Wrench,
  Lock,
  Calculator,
};

export default async function HomePage() {
  let vehicles: Vehicle[] = [];
  let makes: string[] = [];
  let homePage: HomePageContent | null = null;
  let articles: CmsArticle[] = [];

  try {
    const [vehRes, cmsRes] = await Promise.all([
      fetchPublicVehicles({ pageSize: 6 }),
      fetchPublicCms(),
    ]);
    vehicles = vehRes.data;
    makes = vehRes.meta.facets.makes;
    homePage = cmsRes.data.homePage;
    articles = cmsRes.data.articles || [];
  } catch {
    // Fallback rendered cleanly if backend is unavailable
  }

  const trustPillars = homePage?.trustPillars || [
    {
      title: '100% Company-Owned Stock',
      description:
        'We buy, recondition, and stand behind every single car in our showroom—never unvetted listings.',
      icon: 'ShieldCheck',
    },
    {
      title: '150-Point Mechanical Audit',
      description:
        'Full diagnostics, roadworthy certification, and verified service history before any car hits the floor.',
      icon: 'Wrench',
    },
    {
      title: '48-Hour Refundable Hold',
      description:
        'Reserve any available vehicle online with a $500 refundable Stripe deposit while you inspect and test drive.',
      icon: 'Lock',
    },
    {
      title: 'Tailored Finance & Trade-Ins',
      description:
        'Fast pre-approval estimates and fair market valuations for your existing vehicle.',
      icon: 'Calculator',
    },
  ];

  const testimonials = homePage?.testimonials || [];
  const faqs = homePage?.faqs || [];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage: `url(${
              homePage?.heroImageUrl ||
              'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=1800&q=85'
            })`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/35" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-2xl space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              {homePage?.heroBadge || '150-Point Workshop Certified'}
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
              {homePage?.heroTitle || 'Transparent Car Buying, Built Around Trust.'}
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              {homePage?.heroSubtitle ||
                'Every vehicle in our showroom is company-owned, independently inspected, and presented with clear fixed pricing and flexible finance.'}
            </p>

            {/* Quick Showroom Search */}
            <form
              action="/vehicles"
              method="GET"
              className="mt-8 flex flex-col sm:flex-row gap-2.5 rounded-2xl bg-white p-2.5 shadow-2xl text-slate-900"
            >
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="h-4 w-4 text-slate-400 shrink-0" />
                <input
                  name="search"
                  placeholder="Search make, model, or stock # (e.g. Porsche, Tesla, SUV)..."
                  className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
              {makes.length > 0 && (
                <select
                  name="make"
                  defaultValue=""
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700"
                >
                  <option value="">All Makes</option>
                  {makes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="submit"
                className="h-10 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                Search Cars
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Clear PPSR History
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Online $500 Refundable Hold
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Same-Day Showroom Test Drives
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED SHOWROOM INVENTORY */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Curated Showroom
            </p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">
              Featured Vehicles Ready for Inspection
            </h2>
          </div>
          <Link
            href="/vehicles"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800"
          >
            View All Showroom Stock
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {vehicles.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {vehicles.map((vehicle) => (
              <VehicleCard key={vehicle.documentId} vehicle={vehicle} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-slate-600">
              Showroom vehicles will appear here once the Strapi backend is running.
            </p>
          </div>
        )}
      </section>

      {/* TRUST PILLARS */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              The Apex Standard
            </p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">
              {homePage?.aboutSectionTitle || 'A Modern Showroom Without the Guesswork'}
            </h2>
            <p className="mt-3 text-slate-600">
              {homePage?.aboutSectionBody ||
                'Every car is owned directly by our dealership, mechanically audited, and backed by transparent documentation.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {trustPillars.map((pillar) => {
              const Icon = ICON_MAP[pillar.icon || 'ShieldCheck'] || ShieldCheck;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 space-y-3"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-950">{pillar.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pillar.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINANCING CALLOUT */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-slate-900 p-8 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Tailored Repayments
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight">
              {homePage?.financingHeadline || 'Flexible Dealership Finance'}
            </h2>
            <p className="text-slate-300 leading-relaxed">
              {homePage?.financingBody ||
                'Estimate weekly repayments instantly across 3 to 7 year terms and submit a personalised finance enquiry with zero impact to your credit score.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/financing"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-500 transition-colors"
            >
              Open Finance Calculator
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-700 px-6 text-sm font-bold text-white hover:bg-slate-800 transition-colors"
            >
              Request Trade-In Appraisal
            </Link>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 mb-8">
              Recent Showroom Handovers
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {testimonials.map((t, idx) => (
                <div
                  key={`${t.name}-${idx}`}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4"
                >
                  <div className="flex gap-1 text-amber-500">
                    {Array.from({ length: t.rating || 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-sm font-bold text-slate-950">{t.name}</p>
                    <p className="text-xs text-slate-500">
                      {t.role} • {t.vehicle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* BUYING GUIDES & FAQS */}
      {(articles.length > 0 || faqs.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          {articles.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-extrabold text-slate-950">Buyer Guides & Insights</h2>
                <Link href="/blog" className="text-xs font-bold text-emerald-700 hover:underline">
                  View All Guides →
                </Link>
              </div>
              <div className="space-y-4">
                {articles.slice(0, 3).map((art) => (
                  <Link
                    key={art.documentId}
                    href={`/blog/${art.slug}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-5 space-y-2 hover:border-emerald-300 transition-colors"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      {art.category.replace('_', ' ')}
                    </span>
                    <h3 className="text-base font-bold text-slate-950">{art.title}</h3>
                    <p className="text-sm text-slate-600">{art.excerpt}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {faqs.length > 0 && (
            <div className="space-y-5">
              <h2 className="text-2xl font-extrabold text-slate-950">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {faqs.map((faq, i) => (
                  <details
                    key={i}
                    className="group rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <summary className="cursor-pointer list-none font-bold text-slate-950 flex justify-between items-center gap-4">
                      <span>{faq.question}</span>
                      <span className="text-emerald-600 text-lg group-open:rotate-45 transition-transform">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
