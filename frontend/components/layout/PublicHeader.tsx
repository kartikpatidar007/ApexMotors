'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Car, Menu, Phone, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { SiteSetting } from '@/types/dealership';

const DEFAULT_NAV_LINKS = [
  { href: '/vehicles', label: 'Showroom' },
  { href: '/services', label: 'Services' },
  { href: '/financing', label: 'Finance' },
  { href: '/blog', label: 'Guides' },
  { href: '/about', label: '150-Point Standard' },
  { href: '/contact', label: 'Contact' },
];

export function PublicHeader({ siteSetting }: { siteSetting?: SiteSetting | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const brandName = siteSetting?.dealershipName || 'Apex Motors';
  const phone = siteSetting?.phone || '+61 2 9000 4500';
  const navLinks =
    Array.isArray(siteSetting?.navigationLinks) && siteSetting.navigationLinks.length > 0
      ? siteSetting.navigationLinks
      : DEFAULT_NAV_LINKS;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="bg-slate-950 text-slate-200 text-xs py-1.5 px-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            100% Company-Owned Showroom Inventory • 150-Point Certified
          </span>
          <a
            href={`tel:${phone.replace(/\s+/g, '')}`}
            className="hidden sm:flex items-center gap-1.5 hover:text-white transition-colors"
          >
            <Phone className="h-3 w-3 text-emerald-400" />
            {phone}
          </a>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white group-hover:bg-emerald-600 transition-colors">
            <Car className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-950">
              {brandName}
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-500">
              Digital Dealership
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-slate-100 text-slate-950 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/admin"
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors px-2 py-1"
          >
            Staff Portal
          </Link>
          <Link
            href="/vehicles"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors"
          >
            Browse Cars
          </Link>
        </div>

        <button
          type="button"
          suppressHydrationWarning
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden rounded-lg p-2 text-slate-700 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Staff Portal
          </Link>
        </div>
      )}
    </header>
  );
}
