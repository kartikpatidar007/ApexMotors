import Link from 'next/link';
import { Car, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { SiteSetting } from '@/types/dealership';

export function PublicFooter({ siteSetting }: { siteSetting?: SiteSetting | null }) {
  const name = siteSetting?.dealershipName || 'Apex Motors';
  const phone = siteSetting?.phone || '+61 2 9000 4500';
  const whatsapp = (siteSetting?.whatsappNumber || '61290004500').replace(/[^\d]/g, '');
  const email = siteSetting?.email || 'concierge@apexmotors.example.com';
  const address = siteSetting?.address || '420 Parramatta Road, Burwood NSW 2134';
  const hours = siteSetting?.businessHours || [
    { day: 'Mon - Fri', hours: '8:30 AM - 6:00 PM' },
    { day: 'Saturday', hours: '9:00 AM - 5:00 PM' },
    { day: 'Sunday', hours: '10:00 AM - 4:00 PM' },
  ];

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300 mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600">
                <Car className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold tracking-tight">{name}</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {siteSetting?.tagline ||
                'Curated company-owned pre-owned and prestige vehicles, independently inspected and transparently priced.'}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Showroom
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/vehicles" className="hover:text-white transition-colors">
                  All Available Vehicles
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Dealership Services
                </Link>
              </li>
              <li>
                <Link href="/financing" className="hover:text-white transition-colors">
                  Finance Calculator
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white transition-colors">
                  Buyer Guides & Blog
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-white transition-colors">
                  Compare Vehicles
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Enquire or Sell Your Car
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Showroom Hours
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              {hours.map((h) => (
                <li key={h.day} className="flex justify-between gap-4">
                  <span>{h.day}</span>
                  <span className="text-slate-200">{h.hours}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Visit & Contact
            </h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-emerald-400 shrink-0" />
                <a href={`tel:${phone.replace(/\s+/g, '')}`} className="hover:text-white">
                  {phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-emerald-400 shrink-0" />
                <a href={`mailto:${email}`} className="hover:text-white">
                  {email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  WhatsApp Concierge
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {name}. All rights reserved. Dealer Licence #MD-084219.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/admin/login" className="hover:text-slate-300">
              Staff Dashboard
            </Link>
            <Link href="/contact" className="hover:text-slate-300">
              Privacy & Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
