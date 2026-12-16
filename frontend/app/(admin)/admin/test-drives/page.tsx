'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Card, Select, Switch, Table, Tag, Typography } from 'antd';
import { fetchTestDrives, updateTestDrive } from '@/services/api';
import { formatEnumLabel } from '@/lib/formatters';
import type { TestDrive } from '@/types/dealership';

export default function AdminTestDrivesPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-test-drives'],
    queryFn: () => fetchTestDrives(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, any> }) =>
      updateTestDrive(id, payload),
    onSuccess: () => {
      message.success('Test drive booking updated');
      queryClient.invalidateQueries({ queryKey: ['admin-test-drives'] });
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-0">
          Test Drive Appointments
        </Typography.Title>
        <Typography.Text type="secondary">
          Confirm showroom bookings, verify driver licences, and track appointment completion
        </Typography.Text>
      </div>

      <Card>
        <Table
          loading={isLoading}
          dataSource={data?.data || []}
          rowKey="documentId"
          scroll={{ x: 900 }}
          columns={[
            {
              title: 'Booking #',
              dataIndex: 'bookingCode',
              render: (v: string) => <span className="font-mono text-xs font-semibold">{v}</span>,
            },
            {
              title: 'Customer',
              render: (_: any, r: TestDrive) => (
                <div>
                  <div className="font-semibold">{r.customerName}</div>
                  <div className="text-xs text-slate-500">
                    {r.customerEmail} • {r.customerPhone}
                  </div>
                </div>
              ),
            },
            {
              title: 'Vehicle',
              render: (_: any, r: TestDrive) =>
                r.vehicle ? `${r.vehicle.stockNumber} — ${r.vehicle.title}` : '—',
            },
            {
              title: 'Requested Slot',
              render: (_: any, r: TestDrive) => (
                <Tag color="blue">
                  {r.preferredDate} @ {r.preferredTimeSlot}
                </Tag>
              ),
            },
            {
              title: 'Licence Verified',
              dataIndex: 'driverLicenseVerified',
              render: (checked: boolean, r: TestDrive) => (
                <Switch
                  checked={checked}
                  onChange={(val) =>
                    updateMutation.mutate({
                      id: r.documentId,
                      payload: { driverLicenseVerified: val },
                    })
                  }
                />
              ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string, r: TestDrive) => (
                <Select
                  size="small"
                  value={s}
                  className="w-36"
                  onChange={(val) =>
                    updateMutation.mutate({ id: r.documentId, payload: { status: val } })
                  }
                  options={['pending', 'confirmed', 'completed', 'cancelled', 'no_show'].map(
                    (v) => ({ value: v, label: formatEnumLabel(v) })
                  )}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
