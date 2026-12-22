'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Alert, Button, Card, Divider, Form, Input, Space, Typography } from 'antd';
import { Car, Lock, User } from 'lucide-react';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { getClientToken } from '@/services/api';
import { isTurnstileClientEnabled, TurnstileWidget } from '@/components/ui/TurnstileWidget';

const SHOW_DEMO_QUICK_FILL = process.env.NODE_ENV !== 'production';

function AdminLoginFormInner() {
  const { signIn } = useAdminAuth();
  const searchParams = useSearchParams();
  const [form] = Form.useForm();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  const nextParam = searchParams.get('next');
  const targetUrl =
    nextParam && nextParam.startsWith('/admin') && !nextParam.startsWith('/admin/login')
      ? nextParam
      : '/admin';

  useEffect(() => {
    // Ensure cookie & localStorage aren't stale if user explicitly came to login
    if (typeof window !== 'undefined' && getClientToken() && searchParams.get('next')) {
      // keep user on login so they can re-authenticate if middleware bounced them
    }
  }, [searchParams]);

  const onFinish = async (values: { identifier: string; password: string }) => {
    setError(null);
    if (isTurnstileClientEnabled() && !turnstileToken) {
      setError('Please complete the security verification check.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(values.identifier, values.password, turnstileToken);
      // Full navigation ensures middleware receives the newly set cookie cleanly without stale 307 cache
      window.location.assign(targetUrl);
    } catch (err: any) {
      setError(err?.message || 'Invalid credentials or inactive staff account.');
      setSubmitting(false);
      setCaptchaResetKey((k) => k + 1);
    }
  };

  const fillDemo = (email: string) => {
    form.setFieldsValue({ identifier: email, password: 'ApexStaff2026!' });
    setError(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
      <Card className="w-full max-w-md shadow-2xl border-slate-800">
        <div className="text-center mb-6 space-y-2">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
            <Car size={24} />
          </div>
          <Typography.Title level={3} className="!mb-0">
            Apex Motors Staff Portal
          </Typography.Title>
          <Typography.Text type="secondary">
            Role-based dealership management & financial console
          </Typography.Text>
        </div>

        {error && <Alert type="error" message={error} showIcon className="mb-4" />}

        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item
            name="identifier"
            label="Staff Email or Username"
            rules={[{ required: true, message: 'Enter your email or username' }]}
          >
            <Input
              prefix={<User size={15} className="text-slate-400" />}
              placeholder="owner@apexmotors.example.com"
              autoComplete="username"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Password"
            rules={[{ required: true, message: 'Enter your password' }]}
          >
            <Input.Password
              prefix={<Lock size={15} className="text-slate-400" />}
              placeholder="••••••••"
              autoComplete="current-password"
              size="large"
            />
          </Form.Item>

          <div className="mb-4 flex justify-center">
            <TurnstileWidget onVerify={setTurnstileToken} resetKey={captchaResetKey} />
          </div>

          <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
            Sign In to Admin Dashboard
          </Button>
        </Form>

        {SHOW_DEMO_QUICK_FILL && (
          <>
            <Divider plain>Seeded Staff Quick-Fill (Local Dev)</Divider>
            <Space wrap className="w-full justify-center">
              <Button size="small" onClick={() => fillDemo('owner@apexmotors.example.com')}>
                Owner
              </Button>
              <Button size="small" onClick={() => fillDemo('sales@apexmotors.example.com')}>
                Sales Mgr
              </Button>
              <Button size="small" onClick={() => fillDemo('inventory@apexmotors.example.com')}>
                Inventory Mgr
              </Button>
              <Button size="small" onClick={() => fillDemo('finance@apexmotors.example.com')}>
                Accountant
              </Button>
            </Space>
          </>
        )}

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-slate-500 hover:text-slate-900">
            ← Return to Public Dealership Showroom
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <AdminLoginFormInner />
    </Suspense>
  );
}
