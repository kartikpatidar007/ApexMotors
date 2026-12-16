'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Check, Fuel, Gauge, GitCompare, Settings2, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useCompare } from '@/features/vehicles/CompareContext';
import {
  calculateEstimatedWeeklyPayment,
  formatCurrency,
  formatEnumLabel,
  formatMileage,
} from '@/lib/formatters';
import type { Vehicle } from '@/types/dealership';

export function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const { isSelected, toggleCompare } = useCompare();
  const compared = isSelected(vehicle.documentId);

  const weekly = calculateEstimatedWeeklyPayment(vehicle.price, vehicle.price * 0.1, 5, 7.49);
  const imageUrl =
    vehicle.primaryImageUrl ||
    'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=80';

  const savings =
    vehicle.originalPrice && vehicle.originalPrice > vehicle.price
      ? vehicle.originalPrice - vehicle.price
      : 0;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <Link href={`/vehicles/${vehicle.slug}`} className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 block">
        <Image
          src={imageUrl}
          alt={vehicle.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {vehicle.status === 'reserved' ? (
            <Badge variant="warning" className="shadow-sm backdrop-blur-xs">
              Reserved Hold
            </Badge>
          ) : (
            <Badge variant="success" className="shadow-sm backdrop-blur-xs">
              Available
            </Badge>
          )}
          {vehicle.condition === 'certified_pre_owned' && (
            <Badge className="bg-slate-900/90 text-white border-transparent shadow-sm">
              <ShieldCheck className="mr-1 h-3 w-3 text-emerald-400" />
              150-Pt Certified
            </Badge>
          )}
        </div>
        {savings > 0 && (
          <div className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            Save {formatCurrency(savings)}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/vehicles/${vehicle.slug}`} className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {vehicle.make} • {vehicle.stockNumber}
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-950 line-clamp-1 group-hover:text-emerald-700 transition-colors">
              {vehicle.title}
            </h3>
            {vehicle.trim && (
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{vehicle.trim}</p>
            )}
          </Link>
          <button
            type="button"
            onClick={() => toggleCompare(vehicle)}
            suppressHydrationWarning
            title={compared ? 'Remove from comparison' : 'Add to comparison'}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer ${
              compared
                ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {compared ? <Check className="h-3 w-3" /> : <GitCompare className="h-3 w-3" />}
            {compared ? 'Added' : 'Compare'}
          </button>
        </div>

        <Link
          href={`/vehicles/${vehicle.slug}`}
          className="mt-4 grid grid-cols-2 gap-y-2 gap-x-3 border-y border-slate-100 py-3 text-xs text-slate-600"
        >
          <div className="flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-slate-400" />
            <span>{formatMileage(vehicle.mileage)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-slate-400" />
            <span>{formatEnumLabel(vehicle.transmission)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-slate-400" />
            <span>{formatEnumLabel(vehicle.fuelType)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>{vehicle.year}</span>
          </div>
        </Link>

        <Link href={`/vehicles/${vehicle.slug}`} className="mt-auto pt-4 flex items-end justify-between">
          <div>
            {savings > 0 && (
              <span className="block text-xs text-slate-400 line-through">
                {formatCurrency(vehicle.originalPrice)}
              </span>
            )}
            <span className="text-2xl font-extrabold tracking-tight text-slate-950">
              {formatCurrency(vehicle.price)}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[11px] font-medium text-slate-500">Est. Finance</span>
            <span className="text-sm font-bold text-emerald-700">
              {formatCurrency(weekly)}/wk
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}
