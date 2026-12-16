'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { ArrowRight, GitCompare, X } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import type { Vehicle } from '@/types/dealership';

const STORAGE_KEY = 'apex_compare_vehicles';
const MAX_COMPARE = 3;

interface CompareContextValue {
  items: Vehicle[];
  toggleCompare: (vehicle: Vehicle) => void;
  isSelected: (documentId: string) => boolean;
  clearCompare: () => void;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Vehicle[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed.slice(0, MAX_COMPARE));
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  const persist = (next: Vehicle[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const toggleCompare = useCallback(
    (vehicle: Vehicle) => {
      const exists = items.some((v) => v.documentId === vehicle.documentId);
      if (exists) {
        persist(items.filter((v) => v.documentId !== vehicle.documentId));
      } else {
        const next = [...items, vehicle].slice(-MAX_COMPARE);
        persist(next);
      }
    },
    [items]
  );

  const isSelected = useCallback(
    (documentId: string) => items.some((v) => v.documentId === documentId),
    [items]
  );

  const clearCompare = useCallback(() => {
    persist([]);
  }, []);

  return (
    <CompareContext.Provider value={{ items, toggleCompare, isSelected, clearCompare }}>
      {children}
      {items.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[94%] max-w-4xl -translate-x-1/2 rounded-2xl border border-slate-800 bg-slate-950/95 p-3.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-x-auto">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 shrink-0">
                <GitCompare className="h-4 w-4" />
                Compare ({items.length}/3)
              </div>
              {items.map((v) => (
                <div
                  key={v.documentId}
                  className="flex items-center gap-2 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs shrink-0"
                >
                  <span className="font-semibold max-w-[140px] truncate">{v.title}</span>
                  <span className="text-slate-400">{formatCurrency(v.price)}</span>
                  <button
                    type="button"
                    onClick={() => toggleCompare(v)}
                    aria-label={`Remove ${v.title} from comparison`}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-slate-400 hover:text-white px-2 py-1 cursor-pointer"
              >
                Clear
              </button>
              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors"
              >
                Compare Now
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  return (
    ctx || {
      items: [],
      toggleCompare: () => {},
      isSelected: () => false,
      clearCompare: () => {},
    }
  );
}
