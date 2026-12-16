import { VehicleCatalogClient } from '@/features/vehicles/VehicleCatalogClient';

export const dynamic = 'force-dynamic';

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const initialQuery: Record<string, string> = {};
  Object.entries(resolved).forEach(([k, v]) => {
    if (typeof v === 'string') initialQuery[k] = v;
  });

  return <VehicleCatalogClient initialQuery={initialQuery} />;
}
