'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { fetchPublicVehicles } from '@/services/api';
import { VehicleCard } from '@/components/vehicles/VehicleCard';
import { formatEnumLabel } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';

interface VehicleCatalogClientProps {
  initialQuery: Record<string, string>;
}

export function VehicleCatalogClient({ initialQuery }: VehicleCatalogClientProps) {
  const [search, setSearch] = useState(initialQuery.search || '');
  const [make, setMake] = useState(initialQuery.make || 'all');
  const [model, setModel] = useState(initialQuery.model || '');
  const [bodyType, setBodyType] = useState(initialQuery.bodyType || 'all');
  const [fuelType, setFuelType] = useState(initialQuery.fuelType || 'all');
  const [transmission, setTransmission] = useState(initialQuery.transmission || 'all');
  const [minYear, setMinYear] = useState(initialQuery.minYear || '');
  const [maxYear, setMaxYear] = useState(initialQuery.maxYear || '');
  const [maxMileage, setMaxMileage] = useState(initialQuery.maxMileage || '');
  const [minPrice, setMinPrice] = useState(initialQuery.minPrice || '');
  const [maxPrice, setMaxPrice] = useState(initialQuery.maxPrice || '');
  const [sort, setSort] = useState(initialQuery.sort || 'featured');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      'public-vehicles',
      {
        search,
        make,
        model,
        bodyType,
        fuelType,
        transmission,
        minYear,
        maxYear,
        maxMileage,
        minPrice,
        maxPrice,
        sort,
        page,
      },
    ],
    queryFn: () =>
      fetchPublicVehicles({
        search: search || undefined,
        make: make !== 'all' ? make : undefined,
        model: model || undefined,
        bodyType: bodyType !== 'all' ? bodyType : undefined,
        fuelType: fuelType !== 'all' ? fuelType : undefined,
        transmission: transmission !== 'all' ? transmission : undefined,
        minYear: minYear || undefined,
        maxYear: maxYear || undefined,
        maxMileage: maxMileage || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        sort: sort !== 'featured' ? sort : undefined,
        page,
        pageSize: 12,
      }),
  });

  const vehicles = data?.data || [];
  const facets = data?.meta.facets;
  const pagination = data?.meta.pagination;

  const resetFilters = () => {
    setSearch('');
    setMake('all');
    setModel('');
    setBodyType('all');
    setFuelType('all');
    setTransmission('all');
    setMinYear('');
    setMaxYear('');
    setMaxMileage('');
    setMinPrice('');
    setMaxPrice('');
    setSort('featured');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Live Dealership Inventory
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">
            Browse Certified Showroom Vehicles
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {pagination?.total ?? vehicles.length} company-owned vehicles available for inspection,
            test drive, comparison, or online hold.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-500">Sort by:</span>
          <Select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="featured">Featured First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="year_desc">Year: Newest First</option>
            <option value="mileage_asc">Mileage: Lowest First</option>
          </Select>
        </div>
      </div>

      {/* Comprehensive Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Filter className="h-4 w-4 text-emerald-600" />
            Filter Inventory
          </div>
          <button
            type="button"
            onClick={resetFilters}
            suppressHydrationWarning
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, stock #, trim..."
              className="pl-9"
            />
          </div>

          <Select
            value={make}
            onChange={(e) => {
              setMake(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Makes</option>
            {(facets?.makes || []).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>

          <Input
            value={model}
            onChange={(e) => {
              setModel(e.target.value);
              setPage(1);
            }}
            placeholder="Model (e.g. Macan)"
          />

          <Select
            value={bodyType}
            onChange={(e) => {
              setBodyType(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Body Types</option>
            {(facets?.bodyTypes || ['suv', 'sedan', 'hatchback', 'coupe', 'pickup']).map((b) => (
              <option key={b} value={b}>
                {formatEnumLabel(b)}
              </option>
            ))}
          </Select>

          <Select
            value={fuelType}
            onChange={(e) => {
              setFuelType(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Fuel Types</option>
            {(facets?.fuelTypes || ['petrol', 'hybrid', 'electric', 'diesel']).map((f) => (
              <option key={f} value={f}>
                {formatEnumLabel(f)}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Select
            value={transmission}
            onChange={(e) => {
              setTransmission(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Transmissions</option>
            {(facets?.transmissions || ['automatic', 'dct', 'cvt', 'manual']).map((t) => (
              <option key={t} value={t}>
                {formatEnumLabel(t)}
              </option>
            ))}
          </Select>

          <Select
            value={minYear}
            onChange={(e) => {
              setMinYear(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Min Year</option>
            {[2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025].map((y) => (
              <option key={y} value={y}>
                From {y}
              </option>
            ))}
          </Select>

          <Select
            value={maxYear}
            onChange={(e) => {
              setMaxYear(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Max Year</option>
            {[2026, 2025, 2024, 2023, 2022, 2021].map((y) => (
              <option key={y} value={y}>
                Up to {y}
              </option>
            ))}
          </Select>

          <Select
            value={maxMileage}
            onChange={(e) => {
              setMaxMileage(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Any Mileage</option>
            <option value="15000">Under 15,000 km</option>
            <option value="30000">Under 30,000 km</option>
            <option value="50000">Under 50,000 km</option>
            <option value="80000">Under 80,000 km</option>
          </Select>

          <Select
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Min Price</option>
            <option value="50000">$50,000+</option>
            <option value="70000">$70,000+</option>
            <option value="90000">$90,000+</option>
          </Select>

          <Select
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Max Price</option>
            <option value="70000">Under $70,000</option>
            <option value="90000">Under $90,000</option>
            <option value="110000">Under $110,000</option>
            <option value="150000">Under $150,000</option>
          </Select>
        </div>
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center space-y-3">
          <h3 className="text-lg font-bold text-slate-900">No vehicles match your filters</h3>
          <p className="text-sm text-slate-500">
            Try clearing one or more filters or broadening your price/year range.
          </p>
          <Button variant="outline" onClick={resetFilters}>
            Show All Vehicles
          </Button>
        </div>
      ) : (
        <div className={isFetching ? 'opacity-70 transition-opacity' : ''}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {vehicles.map((vehicle) => (
              <VehicleCard key={vehicle.documentId} vehicle={vehicle} />
            ))}
          </div>

          {pagination && pagination.pageCount > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="px-4 text-sm font-medium text-slate-600">
                Page {pagination.page} of {pagination.pageCount}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
