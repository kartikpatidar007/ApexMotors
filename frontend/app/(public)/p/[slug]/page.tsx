import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { fetchPublicCmsPageBySlug } from '@/services/api';
import { buildCanonicalUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetchPublicCmsPageBySlug(slug);
    const p = res.data;
    if (!p) return {};
    return {
      title: p.seoTitle || `${p.title} | Apex Motors`,
      description: p.seoDescription || p.heroSubtitle || p.title,
      alternates: { canonical: buildCanonicalUrl(`/p/${p.slug}`) },
    };
  } catch {
    return { title: 'Apex Motors' };
  }
}

export default async function DynamicCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  try {
    const res = await fetchPublicCmsPageBySlug(slug);
    const page = res.data;
    if (!page) notFound();

    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
        <div className="space-y-4">
          {page.heroBadge && (
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
              <ShieldCheck className="h-4 w-4" />
              {page.heroBadge}
            </span>
          )}
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
            {page.heroTitle || page.title}
          </h1>
          {page.heroSubtitle && (
            <p className="text-lg text-slate-600 leading-relaxed">{page.heroSubtitle}</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-700 leading-relaxed whitespace-pre-line">
          {page.body}
        </div>

        <div className="flex gap-4">
          <Link
            href="/vehicles"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700"
          >
            Browse Showroom Inventory
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-sm font-bold text-slate-900 hover:bg-slate-50"
          >
            Contact Dealership
          </Link>
        </div>
      </div>
    );
  } catch {
    notFound();
  }
}
