import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchPublicCms, fetchPublicVehicleBySlug } from '@/services/api';
import { VehicleDetailClient } from '@/features/vehicles/VehicleDetailClient';
import { buildCanonicalUrl, buildVehicleJsonLd } from '@/lib/seo';
import { formatCurrency } from '@/lib/formatters';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const res = await fetchPublicVehicleBySlug(slug);
    const v = res.data;
    if (!v) return {};
    const title = `${v.title} | ${formatCurrency(v.price)} | Apex Motors`;
    const description =
      v.shortDescription ||
      `Buy this ${v.year} ${v.make} ${v.model} (${v.mileage.toLocaleString()} km) — 150-point workshop certified and available for test drive or online hold.`;
    return {
      title,
      description,
      alternates: {
        canonical: buildCanonicalUrl(`/vehicles/${v.slug}`),
      },
      openGraph: {
        title,
        description,
        images: v.primaryImageUrl ? [v.primaryImageUrl] : undefined,
      },
    };
  } catch {
    return { title: 'Vehicle Details | Apex Motors' };
  }
}

export default async function VehicleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  try {
    const [vehRes, cmsRes] = await Promise.all([
      fetchPublicVehicleBySlug(slug),
      fetchPublicCms().catch(() => null),
    ]);
    if (!vehRes.data) notFound();
    const jsonLd = buildVehicleJsonLd(vehRes.data);
    const whatsapp = cmsRes?.data?.siteSetting?.whatsappNumber;

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />
        <VehicleDetailClient vehicle={vehRes.data} whatsappNumber={whatsapp} />
      </>
    );
  } catch {
    notFound();
  }
}
