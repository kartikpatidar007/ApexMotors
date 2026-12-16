'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import { fetchReservations, updateReservation } from '@/services/api';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { formatCurrency, formatEnumLabel } from '@/lib/formatters';
import type { Reservation } from '@/types/dealership';

const STATUS_COLORS: Record<string, string> = {
  active: 'green',
  pending_payment: 'gold',
  converted_to_sale: 'blue',
  cancelled: 'default',
  expired: 'default',
  refunded: 'red',
};

export default function AdminReservationsPage() {
  const { message } = App.useApp();
  const { hasRole } = useAdminAuth();
  const queryClient = useQueryClient();
  const canManage = hasRole(['owner', 'sales_manager']);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reservations'],
    queryFn: () => fetchReservations(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateReservation(id, { status }),
    onSuccess: () => {
      message.success('Reservation updated and vehicle status synced');
      queryClient.invalidateQueries({ queryKey: ['admin-reservations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
    },
    onError: (err: any) => message.error(err?.message || 'Action failed'),
  });

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-0">
          Vehicle Reservations & Holds
        </Typography.Title>
        <Typography.Text type="secondary">
          Manage 48-hour customer deposits, release expired holds, or refund deposits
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
              title: 'Code',
              dataIndex: 'reservationCode',
              render: (v: string) => <span className="font-mono text-xs font-semibold">{v}</span>,
            },
            {
              title: 'Customer',
              render: (_: any, r: Reservation) => (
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
              render: (_: any, r: Reservation) =>
                r.vehicle ? `${r.vehicle.stockNumber} — ${r.vehicle.title}` : '—',
            },
            {
              title: 'Deposit',
              dataIndex: 'depositAmount',
              align: 'right',
              render: (v: number, r: Reservation) => (
                <span className="font-bold">{formatCurrency(v, r.currency)}</span>
              ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => (
                <Tag color={STATUS_COLORS[s] || 'default'}>{formatEnumLabel(s)}</Tag>
              ),
            },
            {
              title: 'Expires',
              dataIndex: 'expiresAt',
              render: (d: string) => (d ? new Date(d).toLocaleString() : '—'),
            },
            {
              title: 'Actions',
              render: (_: any, r: Reservation) =>
                canManage && (r.status === 'active' || r.status === 'pending_payment') ? (
                  <Space>
                    <Popconfirm
                      title="Cancel hold & return vehicle to Available?"
                      onConfirm={() =>
                        updateMutation.mutate({ id: r.documentId, status: 'cancelled' })
                      }
                    >
                      <Button size="small">Release Hold</Button>
                    </Popconfirm>
                    <Popconfirm
                      title="Mark deposit refunded & release vehicle?"
                      onConfirm={() =>
                        updateMutation.mutate({ id: r.documentId, status: 'refunded' })
                      }
                    >
                      <Button size="small" danger>
                        Refund
                      </Button>
                    </Popconfirm>
                  </Space>
                ) : (
                  '—'
                ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
