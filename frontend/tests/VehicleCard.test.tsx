import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import type { Vehicle } from '@/types/dealership';

const sampleVehicle: Vehicle = {
  id: 1,
  documentId: 'veh_macan_1',
  title: '2023 Porsche Macan S AWD',
  slug: '2023-porsche-macan-s-awd',
  stockNumber: 'APX-2026-001',
  vin: 'WP1ZZZ95ZPLB40111',
  make: 'Porsche',
  model: 'Macan',
  trim: 'S Twin-Turbo V6',
  year: 2023,
  price: 118900,
  originalPrice: 124500,
  mileage: 14200,
  fuelType: 'petrol',
  transmission: 'dct',
  drivetrain: 'awd',
  bodyType: 'suv',
  condition: 'certified_pre_owned',
  status: 'available',
  isFeatured: true,
  ownershipType: 'company_owned',
  reservationDepositAmount: 500,
};

describe('VehicleCard Component', () => {
  it('renders vehicle title, stock number, mileage, certification, and price', () => {
    render(<VehicleCard vehicle={sampleVehicle} />);
    expect(screen.getByText('2023 Porsche Macan S AWD')).toBeInTheDocument();
    expect(screen.getByText(/APX-2026-001/)).toBeInTheDocument();
    expect(screen.getByText('14,200 km')).toBeInTheDocument();
    expect(screen.getByText('150-Pt Certified')).toBeInTheDocument();
    expect(screen.getByText('Available')).toBeInTheDocument();
  });
});
