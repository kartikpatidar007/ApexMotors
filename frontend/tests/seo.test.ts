import { describe, expect, it } from 'vitest';
import { buildAutoDealerJsonLd, buildCanonicalUrl, buildVehicleJsonLd } from '@/lib/seo';
import type { Vehicle } from '@/types/dealership';

describe('Technical SEO & Structured Data Helpers', () => {
  it('builds clean canonical URLs', () => {
    expect(buildCanonicalUrl('vehicles/test-car')).toMatch(/\/vehicles\/test-car$/);
  });

  it('builds AutoDealer and Vehicle JSON-LD with accurate stock availability', () => {
    const dealer = buildAutoDealerJsonLd({ dealershipName: 'Apex Motors' });
    expect(dealer['@type']).toBe('AutoDealer');
    expect(dealer.name).toBe('Apex Motors');

    const vehicle: Vehicle = {
      id: 1,
      documentId: 'v1',
      title: '2024 Lexus NX 350h',
      slug: '2024-lexus-nx-350h',
      stockNumber: 'APX-004',
      vin: 'JTJ123',
      make: 'Lexus',
      model: 'NX 350h',
      year: 2024,
      price: 78900,
      mileage: 11200,
      fuelType: 'hybrid',
      transmission: 'cvt',
      bodyType: 'suv',
      condition: 'certified_pre_owned',
      status: 'available',
      isFeatured: true,
      ownershipType: 'company_owned',
      reservationDepositAmount: 500,
    };

    const jsonLd = buildVehicleJsonLd(vehicle);
    expect(jsonLd['@type']).toBe('Vehicle');
    expect(jsonLd.offers.availability).toBe('https://schema.org/InStock');
    expect(jsonLd.offers.price).toBe(78900);
  });
});
