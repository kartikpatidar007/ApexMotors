import type { SiteSetting, Vehicle } from '@/types/dealership';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export function buildCanonicalUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL.replace(/\/$/, '')}${normalized}`;
}

export function buildAutoDealerJsonLd(siteSetting?: SiteSetting | null) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: siteSetting?.dealershipName || 'Apex Motors',
    description:
      siteSetting?.seoDescription ||
      'Curated company-owned pre-owned and prestige vehicles with 150-point inspection.',
    url: SITE_URL,
    telephone: siteSetting?.phone || '+61 2 9000 4500',
    email: siteSetting?.email || 'concierge@apexmotors.example.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: siteSetting?.address || '420 Parramatta Road, Burwood NSW 2134',
      addressCountry: 'AU',
    },
  };
}

export function buildVehicleJsonLd(vehicle: Vehicle) {
  const availability =
    vehicle.status === 'available'
      ? 'https://schema.org/InStock'
      : vehicle.status === 'reserved'
        ? 'https://schema.org/LimitedAvailability'
        : 'https://schema.org/SoldOut';

  return {
    '@context': 'https://schema.org',
    '@type': 'Vehicle',
    name: vehicle.title,
    description: vehicle.shortDescription || vehicle.description || vehicle.title,
    brand: {
      '@type': 'Brand',
      name: vehicle.make,
    },
    model: vehicle.model,
    vehicleModelDate: vehicle.year,
    vehicleIdentificationNumber: vehicle.vin,
    mileageFromOdometer: {
      '@type': 'QuantitativeValue',
      value: vehicle.mileage,
      unitCode: 'KMT',
    },
    fuelType: vehicle.fuelType,
    vehicleTransmission: vehicle.transmission,
    bodyType: vehicle.bodyType,
    color: vehicle.exteriorColor,
    image: vehicle.primaryImageUrl ? [vehicle.primaryImageUrl] : undefined,
    offers: {
      '@type': 'Offer',
      price: vehicle.price,
      priceCurrency: 'AUD',
      availability,
      url: buildCanonicalUrl(`/vehicles/${vehicle.slug}`),
    },
  };
}
