import type { MetadataRoute } from 'next';
import { fetchPublicCms, fetchPublicVehicles } from '@/services/api';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL.replace(/\/$/, '');
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${base}/vehicles`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${base}/services`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/financing`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/compare`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
  ];

  try {
    const [vehRes, cmsRes] = await Promise.all([
      fetchPublicVehicles({ pageSize: 100 }),
      fetchPublicCms(),
    ]);

    const vehicleEntries: MetadataRoute.Sitemap = (vehRes.data || []).map((v) => ({
      url: `${base}/vehicles/${v.slug}`,
      lastModified: v.createdAt ? new Date(v.createdAt) : now,
      changeFrequency: 'daily',
      priority: 0.85,
    }));

    const articleEntries: MetadataRoute.Sitemap = (cmsRes.data.articles || []).map((a) => ({
      url: `${base}/blog/${a.slug}`,
      lastModified: a.publishedDate ? new Date(a.publishedDate) : now,
      changeFrequency: 'monthly',
      priority: 0.65,
    }));

    const pageEntries: MetadataRoute.Sitemap = (cmsRes.data.pages || []).map((p) => ({
      url: `${base}/p/${p.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.6,
    }));

    return [...staticRoutes, ...vehicleEntries, ...articleEntries, ...pageEntries];
  } catch {
    return staticRoutes;
  }
}
