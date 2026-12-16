import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Calendar } from 'lucide-react';
import { fetchPublicCms } from '@/services/api';
import { buildCanonicalUrl } from '@/lib/seo';
import { formatEnumLabel } from '@/lib/formatters';
import type { CmsArticle } from '@/types/dealership';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Buyer Guides & Automotive Insights | Apex Motors',
  description:
    'Expert guides on 150-point vehicle inspections, EV battery diagnostics, financing, and used prestige car buying.',
  alternates: { canonical: buildCanonicalUrl('/blog') },
};

export default async function BlogIndexPage() {
  let articles: CmsArticle[] = [];
  try {
    const res = await fetchPublicCms();
    articles = res.data.articles || [];
  } catch {
    // graceful fallback
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
          Automotive Journal
        </p>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-950">
          Buyer Guides & Showroom Insights
        </h1>
        <p className="text-slate-600">
          Practical advice from our technicians, buyers, and finance specialists.
        </p>
      </div>

      {articles.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          No published guides yet. Manage articles in the Staff CMS Console.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((art) => (
            <Link
              key={art.documentId}
              href={`/blog/${art.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-lg transition-all"
            >
              <div className="relative aspect-[16/9] bg-slate-100">
                <Image
                  src={
                    art.coverImageUrl ||
                    'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1000&q=80'
                  }
                  alt={art.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-bold uppercase tracking-wider text-emerald-700">
                    {formatEnumLabel(art.category)}
                  </span>
                  {art.publishedDate && (
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {art.publishedDate}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-slate-950 group-hover:text-emerald-700 transition-colors">
                  {art.title}
                </h2>
                <p className="text-sm text-slate-600 line-clamp-3 flex-1">{art.excerpt}</p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 pt-2">
                  Read Guide <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
