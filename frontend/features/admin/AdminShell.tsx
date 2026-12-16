'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  CalendarClock,
  Car,
  CreditCard,
  DollarSign,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  Users,
} from 'lucide-react';
import { Avatar, Button, Drawer, Layout, Menu as AntMenu, Spin, Tag, Typography } from 'antd';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { formatEnumLabel } from '@/lib/formatters';
import type { StaffRole } from '@/types/dealership';

const { Header, Sider, Content } = Layout;

interface NavItem {
  key: string;
  label: string;
  icon: ReactNode;
  roles: StaffRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    key: '/admin',
    label: 'Dashboard',
    icon: <LayoutDashboard size={16} />,
    roles: ['owner', 'sales_manager', 'inventory_manager', 'accountant', 'staff'],
  },
  {
    key: '/admin/inventory',
    label: 'Inventory & Costs',
    icon: <Car size={16} />,
    roles: ['owner', 'inventory_manager', 'sales_manager', 'accountant', 'staff'],
  },
  {
    key: '/admin/expenses',
    label: 'Vehicle Expenses',
    icon: <Receipt size={16} />,
    roles: ['owner', 'inventory_manager', 'accountant', 'sales_manager', 'staff'],
  },
  {
    key: '/admin/enquiries',
    label: 'Enquiries',
    icon: <MessageSquare size={16} />,
    roles: ['owner', 'sales_manager', 'staff'],
  },
  {
    key: '/admin/customers',
    label: 'Customers CRM',
    icon: <Users size={16} />,
    roles: ['owner', 'sales_manager', 'accountant', 'staff'],
  },
  {
    key: '/admin/test-drives',
    label: 'Test Drives',
    icon: <CalendarClock size={16} />,
    roles: ['owner', 'sales_manager', 'staff'],
  },
  {
    key: '/admin/reservations',
    label: 'Reservations',
    icon: <Lock size={16} />,
    roles: ['owner', 'sales_manager', 'accountant', 'staff'],
  },
  {
    key: '/admin/payments',
    label: 'Deposits & Payments',
    icon: <CreditCard size={16} />,
    roles: ['owner', 'sales_manager', 'accountant'],
  },
  {
    key: '/admin/sales',
    label: 'Vehicle Sales',
    icon: <DollarSign size={16} />,
    roles: ['owner', 'sales_manager', 'accountant', 'staff'],
  },
  {
    key: '/admin/reports',
    label: 'Business Reports',
    icon: <BarChart3 size={16} />,
    roles: ['owner', 'sales_manager', 'accountant', 'inventory_manager', 'staff'],
  },
  {
    key: '/admin/cms',
    label: 'Website CMS',
    icon: <FileText size={16} />,
    roles: ['owner', 'sales_manager'],
  },
  {
    key: '/admin/staff',
    label: 'Staff & RBAC',
    icon: <Users size={16} />,
    roles: ['owner'],
  },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, signOut, hasRole } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <Spin size="large" tip="Loading Dealership Console..." />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const menuItems = NAV_ITEMS.filter((item) => hasRole(item.roles)).map((item) => ({
    key: item.key,
    icon: item.icon,
    label: item.label,
    onClick: () => {
      router.push(item.key);
      setMobileOpen(false);
    },
  }));

  const selectedKey =
    NAV_ITEMS.find((i) => i.key !== '/admin' && pathname.startsWith(i.key))?.key || '/admin';

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
          AM
        </div>
        <div>
          <div className="text-sm font-bold text-white leading-tight">Apex Motors</div>
          <div className="text-[11px] text-slate-400">Dealership Admin</div>
        </div>
      </div>

      <AntMenu
        theme="dark"
        mode="inline"
        selectedKeys={[selectedKey]}
        items={menuItems}
        className="flex-1 border-r-0 pt-2"
      />

      <div className="p-4 border-t border-slate-800 space-y-2">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs text-slate-300 hover:text-white px-2 py-1.5 rounded-lg hover:bg-slate-800"
        >
          <Globe size={14} />
          View Public Website
        </Link>
      </div>
    </div>
  );

  return (
    <Layout className="min-h-screen">
      <Sider width={240} breakpoint="lg" collapsedWidth="0" trigger={null} className="hidden lg:block">
        {sidebarContent}
      </Sider>

      <Drawer
        placement="left"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        styles={{ body: { padding: 0, background: '#001529' } }}
        width={240}
      >
        {sidebarContent}
      </Drawer>

      <Layout>
        <Header className="!bg-white border-b border-slate-200 !px-4 sm:!px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              type="text"
              icon={<Menu size={18} />}
              onClick={() => setMobileOpen(true)}
              className="lg:!hidden"
            />
            <Typography.Text strong className="text-slate-800 hidden sm:inline">
              Dealership Operations Portal
            </Typography.Text>
          </div>

          <div className="flex items-center gap-3">
            <Tag color="green" className="!m-0 font-semibold">
              {formatEnumLabel(user.staffRole)}
            </Tag>
            <div className="flex items-center gap-2">
              <Avatar className="!bg-slate-900">
                {(user.fullName || user.username || 'S').charAt(0).toUpperCase()}
              </Avatar>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-semibold text-slate-900">
                  {user.fullName || user.username}
                </div>
                <div className="text-[11px] text-slate-500">{user.email}</div>
              </div>
            </div>
            <Button type="text" danger icon={<LogOut size={16} />} onClick={signOut}>
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </Header>

        <Content className="p-4 sm:p-6 bg-slate-100 min-h-[calc(100vh-64px)]">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
