'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  fetchCurrentStaffUser,
  getClientToken,
  loginStaff,
  setClientToken,
} from '@/services/api';
import type { StaffRole, StaffUser } from '@/types/dealership';

interface AdminAuthContextValue {
  user: StaffUser | null;
  loading: boolean;
  signIn: (identifier: string, password: string, turnstileToken?: string | null) => Promise<void>;
  signOut: () => void;
  hasRole: (roles: StaffRole[]) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  const loadUser = useCallback(async () => {
    if (pathname === '/admin/login') {
      setLoading(false);
      return;
    }

    const token = getClientToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      router.replace('/admin/login');
      return;
    }

    try {
      const me = await fetchCurrentStaffUser(token);
      if (me.blocked || me.isActiveStaff === false) {
        setClientToken(null);
        setUser(null);
        router.replace('/admin/login');
      } else {
        setUser(me);
      }
    } catch {
      setClientToken(null);
      setUser(null);
      router.replace('/admin/login');
    } finally {
      setLoading(false);
    }
  }, [pathname, router]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const signIn = async (identifier: string, password: string, turnstileToken?: string | null) => {
    const res = await loginStaff(identifier.trim(), password, turnstileToken);
    if (res.user.blocked || res.user.isActiveStaff === false) {
      throw new Error('This staff account is inactive or blocked.');
    }
    setClientToken(res.jwt);
    setUser(res.user);
  };

  const signOut = () => {
    setClientToken(null);
    setUser(null);
    router.push('/admin/login');
  };

  const hasRole = (roles: StaffRole[]) => {
    if (!user) return false;
    if (user.staffRole === 'owner') return true;
    return roles.includes(user.staffRole);
  };

  return (
    <AdminAuthContext.Provider value={{ user, loading, signIn, signOut, hasRole }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
