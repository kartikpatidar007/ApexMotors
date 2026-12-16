import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar } from 'lucide-react';
import { fetchPublicArticleBySlug } from '@/services/api';
import { buildCanonicalUrl } from '@/lib/seo';
import { formatEnumLabel } from '@/lib/formatters';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetchPublicArticleBySlug(slug);
    const a = res.data;
    if (!a) return {};
    return {
      title: `${a.title} | Apex Motors Guides`,
      description: a.excerpt || a.title,
      alternates: { canonical: buildCanonicalUrl(`/blog/${a.slug}`) },
      openGraph: {
        title: a.title,
        description: a.excerpt,
        images: a.coverImageUrl ? [a.coverImageUrl] : undefined,
      },
    };
  } catch {
    return { title: 'Buyer Guide | Apex Motors' };
  }
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  try {
    const res = await fetchPublicArticleBySlug(slug);
    const article = res.data;
    if (!article) notFound();

    return (
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          All Buyer Guides
        </Link>

        <header className="space-y-4">
          <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <span>{formatEnumLabel(article.category)}</span>
            {article.publishedDate && (
              <span className="flex items-center gap-1 text-slate-500 font-medium normal-case">
                <Calendar className="h-3.5 w-3.5" />
                {article.publishedDate}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="text-lg text-slate-600 leading-relaxed">{article.excerpt}</p>
          )}
        </header>

        {article.coverImageUrl && (
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-slate-100">
            <Image
              src={article.coverImageUrl}
              alt={article.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-700 leading-relaxed whitespace-pre-line">
          {article.content || article.excerpt}
        </div>
      </article>
    );
  } catch {
    notFound();
  }
}
