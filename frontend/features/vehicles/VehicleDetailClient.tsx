'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Copy,
  Fuel,
  Gauge,
  GitCompare,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Palette,
  Settings2,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCompare } from '@/features/vehicles/CompareContext';
import {
  calculateEstimatedWeeklyPayment,
  formatCurrency,
  formatEnumLabel,
  formatMileage,
} from '@/lib/formatters';
import type { Vehicle } from '@/types/dealership';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { FinanceCalculator } from '@/components/vehicles/FinanceCalculator';
import { VehicleMediaGallery } from '@/components/vehicles/VehicleMediaGallery';
import { EnquiryForm } from '@/features/enquiries/EnquiryForm';
import { TestDriveForm } from '@/features/test-drives/TestDriveForm';
import { ReserveHoldForm } from '@/features/reservations/ReserveHoldForm';

export function VehicleDetailClient({
  vehicle,
  whatsappNumber,
}: {
  vehicle: Vehicle;
  whatsappNumber?: string | null;
}) {
  const { isSelected, toggleCompare } = useCompare();
  const compared = isSelected(vehicle.documentId);

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryPreset, setEnquiryPreset] = useState<{
    type: 'vehicle_enquiry' | 'finance' | 'trade_in';
    message: string;
  }>({
    type: 'vehicle_enquiry',
    message: '',
  });
  const [testDriveOpen, setTestDriveOpen] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [copiedStock, setCopiedStock] = useState(false);

  const savings =
    vehicle.originalPrice && vehicle.originalPrice > vehicle.price
      ? vehicle.originalPrice - vehicle.price
      : 0;

  const weeklyEst = calculateEstimatedWeeklyPayment(
    vehicle.price,
    vehicle.price * 0.15,
    5,
    7.49
  );

  const cleanWa = (whatsappNumber || '61290004500').replace(/[^\d]/g, '') || '61290004500';
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Hi Apex Motors, I'm interested in the ${vehicle.title} (Stock #${vehicle.stockNumber}) listed at ${formatCurrency(
      vehicle.price
    )}.`
  )}`;

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.share) {
      await navigator.share({ title: vehicle.title, url }).catch(() => undefined);
    } else if (navigator.clipboard && url) {
      await navigator.clipboard.writeText(url).catch(() => undefined);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/vehicles"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Showroom Inventory
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="h-4 w-4" />
            Share
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleCompare(vehicle)}
            className={compared ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : ''}
          >
            {compared ? <Check className="h-4 w-4" /> : <GitCompare className="h-4 w-4" />}
            {compared ? 'Added to Compare' : 'Compare Vehicle'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: CATEGORIZED GALLERY (EXTERIOR / INTERIOR / VIDEO) + OVERVIEW + SPECS */}
        <div className="lg:col-span-7 space-y-6">
          <VehicleMediaGallery
            title={vehicle.title}
            status={vehicle.status}
            primaryImageUrl={vehicle.primaryImageUrl}
            galleryUrls={vehicle.galleryUrls}
            exteriorImages={vehicle.exteriorImages}
            interiorImages={vehicle.interiorImages}
            videos={vehicle.videos}
          />

          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Vehicle Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-slate-700 leading-relaxed">
                {vehicle.description || vehicle.shortDescription}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Stock Number</span>
                  <span className="font-mono font-semibold">{vehicle.stockNumber}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">VIN</span>
                  <span className="font-mono font-semibold">{vehicle.vin}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Body Type</span>
                  <span className="font-semibold">{formatEnumLabel(vehicle.bodyType)}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Engine</span>
                  <span className="font-semibold">{vehicle.engine || 'Factory Standard'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Exterior Colour</span>
                  <span className="font-semibold inline-flex items-center gap-1">
                    <Palette className="h-3.5 w-3.5 text-slate-400" />
                    {vehicle.exteriorColor || 'Metallic'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Interior Trim</span>
                  <span className="font-semibold">{vehicle.interiorColor || 'Leather'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Inspection Highlights */}
          {vehicle.inspectionSummary && (
            <Card className="border-emerald-200 bg-emerald-50/40">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    150-Point Workshop Inspection
                  </span>
                  {vehicle.inspectionSummary.overallScore && (
                    <Badge variant="success" className="text-sm">
                      Score: {vehicle.inspectionSummary.overallScore}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(vehicle.inspectionSummary.highlights || []).map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Features */}
          {Array.isArray(vehicle.features) && vehicle.features.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Key Equipment & Factory Options</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {vehicle.features.map((feat, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN: CARBARN-STYLE SPEC SUMMARY, PRICING, ACTIONS & FINANCE */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="sticky top-24">
            <CardContent className="p-6 space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2 font-mono">
                    <span>
                      Stock No: <strong className="text-slate-900">{vehicle.stockNumber}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(vehicle.stockNumber);
                        setCopiedStock(true);
                        setTimeout(() => setCopiedStock(false), 1500);
                      }}
                      title="Copy Stock Number"
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {copiedStock ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <span className="font-mono">VIN: {vehicle.vin}</span>
                </div>

                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">
                  {vehicle.title}
                </h1>
                {vehicle.trim && <p className="text-sm text-slate-500 mt-0.5">{vehicle.trim}</p>}

                <div className="mt-3 flex flex-wrap items-baseline gap-4">
                  <div>
                    <span className="text-3xl font-extrabold tracking-tight text-slate-950">
                      {formatCurrency(vehicle.price)}
                    </span>
                    {savings > 0 && (
                      <span className="ml-2 text-sm text-slate-400 line-through">
                        {formatCurrency(vehicle.originalPrice)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    <span className="text-lg font-extrabold text-slate-950">
                      {formatCurrency(weeklyEst)}
                    </span>{' '}
                    /week
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEnquiryPreset({
                        type: 'trade_in',
                        message: `I have a car to trade in towards the ${vehicle.title} (${vehicle.stockNumber}).`,
                      });
                      setEnquiryOpen(true);
                    }}
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Have a car to trade?
                  </button>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {vehicle.location || 'Burwood Flagship Showroom'}
                  </span>
                </div>
              </div>

              {/* 6-Box Quick Spec Grid (Image 3 style) */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { icon: Gauge, label: 'ODOMETER', value: formatMileage(vehicle.mileage) },
                  { icon: Fuel, label: 'FUEL TYPE', value: formatEnumLabel(vehicle.fuelType) },
                  {
                    icon: Settings2,
                    label: 'TRANSMISSION',
                    value: formatEnumLabel(vehicle.transmission),
                  },
                  {
                    icon: Car,
                    label: 'DRIVETRAIN',
                    value: formatEnumLabel(vehicle.drivetrain || 'awd'),
                  },
                  { icon: Car, label: 'BODY TYPE', value: formatEnumLabel(vehicle.bodyType) },
                  { icon: Users, label: 'SEATS', value: String(vehicle.seats || 5) },
                ].map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 flex items-center gap-2"
                  >
                    <spec.icon className="h-4 w-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-wider text-slate-400">
                        {spec.label}
                      </p>
                      <p className="text-xs font-bold text-slate-900 truncate">{spec.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => {
                    setEnquiryPreset({ type: 'vehicle_enquiry', message: '' });
                    setEnquiryOpen(true);
                  }}
                >
                  <MessageSquare className="h-4 w-4" />
                  {vehicle.status === 'reserved'
                    ? 'Join Priority Waitlist'
                    : 'Enquire About This Vehicle'}
                </Button>

                {vehicle.status !== 'sold' && vehicle.status !== 'delivered' && (
                  <Button
                    variant="default"
                    size="lg"
                    className="w-full"
                    onClick={() => setTestDriveOpen(true)}
                  >
                    <Calendar className="h-4 w-4" />
                    Book a Showroom Test Drive
                  </Button>
                )}

                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  Chat on WhatsApp About This Car
                </a>

                {vehicle.status === 'available' ? (
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full border-emerald-600 text-emerald-700 hover:bg-emerald-50"
                    onClick={() => setReserveOpen(true)}
                  >
                    <Lock className="h-4 w-4" />
                    Place {formatCurrency(vehicle.reservationDepositAmount || 500)} Refundable Hold
                  </Button>
                ) : vehicle.status === 'reserved' ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 text-center font-medium">
                    This vehicle is currently reserved. Leave your details above and our team will
                    contact you if it becomes available.
                  </div>
                ) : null}
              </div>

              <FinanceCalculator
                vehiclePrice={vehicle.price}
                onApplyClick={(summary) => {
                  setEnquiryPreset({ type: 'finance', message: summary });
                  setEnquiryOpen(true);
                }}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* MODALS */}
      <Dialog
        open={enquiryOpen}
        onOpenChange={setEnquiryOpen}
        title={`Enquire: ${vehicle.title}`}
        description={`Stock #${vehicle.stockNumber} — Our dealership team responds within 2 business hours.`}
      >
        <EnquiryForm
          vehicleDocumentId={vehicle.documentId}
          vehicleTitle={vehicle.title}
          defaultType={enquiryPreset.type}
          defaultMessage={enquiryPreset.message}
        />
      </Dialog>

      <Dialog
        open={testDriveOpen}
        onOpenChange={setTestDriveOpen}
        title={`Book Test Drive: ${vehicle.title}`}
        description="Reserve a private showroom viewing and test drive slot."
      >
        <TestDriveForm vehicleDocumentId={vehicle.documentId} vehicleTitle={vehicle.title} />
      </Dialog>

      <Dialog
        open={reserveOpen}
        onOpenChange={setReserveOpen}
        title={`Reserve ${vehicle.title}`}
        description="Secure an exclusive 48-hour hold with a refundable deposit."
      >
        <ReserveHoldForm
          vehicleDocumentId={vehicle.documentId}
          vehicleTitle={vehicle.title}
          depositAmount={vehicle.reservationDepositAmount || 500}
        />
      </Dialog>
    </div>
  );
}
