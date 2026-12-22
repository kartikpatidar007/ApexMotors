'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MapPin, MessageCircle, MessageSquare, Phone, PhoneCall, X } from 'lucide-react';
import { useCompare } from '@/features/vehicles/CompareContext';
import type { SiteSetting } from '@/types/dealership';

export function QuickLinksFab({ siteSetting }: { siteSetting?: SiteSetting | null }) {
  const [open, setOpen] = useState(false);
  const { items } = useCompare();

  const phoneDisplay = siteSetting?.phone || '+61 2 9000 4500';
  const phoneHref = `tel:${phoneDisplay.replace(/\s+/g, '')}`;
  const whatsappClean =
    (siteSetting?.whatsappNumber || '61290004500').replace(/[^\d]/g, '') || '61290004500';
  const smsHref = `sms:${(siteSetting?.smsNumber || phoneDisplay).replace(/\s+/g, '')}`;
  const supportHours = siteSetting?.supportHours || '8 AM - 10 PM';
  const fallbackMaps = `https://maps.google.com/?q=${encodeURIComponent(
    siteSetting?.address || '420 Parramatta Road, Burwood NSW 2134'
  )}`;
  const rawMapsUrl = siteSetting?.googleMapsUrl?.trim();
  const mapsHref =
    rawMapsUrl && /^https?:\/\//i.test(rawMapsUrl) ? rawMapsUrl : fallbackMaps;

  // Lift slightly if comparison bar is visible at bottom
  const bottomClass = items.length > 0 ? 'bottom-24 sm:bottom-24' : 'bottom-5';

  return (
    <div className={`fixed right-5 z-50 flex flex-col items-end ${bottomClass}`}>
      {open && (
        <div className="relative mb-3 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-visible">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close quick links"
            className="absolute -right-2 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="divide-y divide-slate-100">
            <a
              href={phoneHref}
              className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-slate-50 transition-colors rounded-t-2xl"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <PhoneCall className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Call us at {phoneDisplay}
                </div>
                <div className="text-xs text-slate-500">{supportHours}</div>
              </div>
            </a>

            <a
              href={`https://wa.me/${whatsappClean}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Live chat via Whatsapp</div>
                <div className="text-xs text-slate-500">{supportHours}</div>
              </div>
            </a>

            <a
              href={smsHref}
              className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Live chat via SMS</div>
                <div className="text-xs text-slate-500">{supportHours}</div>
              </div>
            </a>

            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="text-sm font-semibold text-slate-900">Navigate on Google Maps</div>
            </a>
          </div>

          <Link
            href="/contact"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-emerald-700 transition-colors rounded-b-2xl"
          >
            <Phone className="h-4 w-4" />
            Contact Us
          </Link>
        </div>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          suppressHydrationWarning
          aria-label="Open dealership quick contact links"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl ring-4 ring-emerald-600/20 hover:bg-emerald-700 hover:scale-105 transition-all cursor-pointer"
        >
          <Phone className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
