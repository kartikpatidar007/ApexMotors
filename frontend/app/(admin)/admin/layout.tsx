'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App as AntdApp, ConfigProvider } from 'antd';
import { AdminAuthProvider } from '@/features/admin/AdminAuthContext';
import { AdminShell } from '@/features/admin/AdminShell';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="min-h-screen bg-slate-950" />;
  }

  return (
    <AntdRegistry>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#059669',
            borderRadius: 8,
          },
        }}
      >
        <AntdApp>
          <AdminAuthProvider>
            <AdminShell>{children}</AdminShell>
          </AdminAuthProvider>
        </AntdApp>
      </ConfigProvider>
    </AntdRegistry>
  );
}
