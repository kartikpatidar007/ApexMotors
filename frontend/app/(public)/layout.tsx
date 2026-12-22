import type { ReactNode } from 'react';
import { fetchPublicCms } from '@/services/api';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { QuickLinksFab } from '@/components/layout/QuickLinksFab';
import { AnalyticsScripts } from '@/components/layout/AnalyticsScripts';
import { CompareProvider } from '@/features/vehicles/CompareContext';
import { buildAutoDealerJsonLd } from '@/lib/seo';
import type { SiteSetting } from '@/types/dealership';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: ReactNode }) {
  let siteSetting: SiteSetting | null = null;
  try {
    const res = await fetchPublicCms();
    siteSetting = res.data.siteSetting;
  } catch {
    // Graceful fallback if backend is offline during static inspection
  }

  const dealerJsonLd = buildAutoDealerJsonLd(siteSetting);

  return (
    <CompareProvider>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(dealerJsonLd).replace(/</g, '\\u003c'),
          }}
        />
        <AnalyticsScripts
          ga4Id={siteSetting?.ga4MeasurementId}
          gtmId={siteSetting?.gtmContainerId}
        />
        <PublicHeader siteSetting={siteSetting} />
        <main className="flex-1">{children}</main>
        <PublicFooter siteSetting={siteSetting} />
        <QuickLinksFab siteSetting={siteSetting} />
      </div>
    </CompareProvider>
  );
}
