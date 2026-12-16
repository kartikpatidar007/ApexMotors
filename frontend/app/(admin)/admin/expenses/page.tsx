'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import { Plus, Trash2 } from 'lucide-react';
import {
  createExpense,
  deleteExpense,
  fetchAdminVehicles,
  fetchExpenses,
} from '@/services/api';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { formatCurrency, formatEnumLabel } from '@/lib/formatters';

const CATEGORIES = [
  'reconditioning',
  'mechanical',
  'bodywork',
  'detailing',
  'inspection',
  'registration',
  'transport',
  'marketing',
  'other',
];

export default function AdminExpensesPage() {
  const { message } = App.useApp();
  const { hasRole } = useAdminAuth();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [form] = Form.useForm();

  const canModify = hasRole(['owner', 'inventory_manager', 'accountant']);

  const { data: expData, isLoading } = useQuery({
    queryKey: ['admin-expenses', categoryFilter],
    queryFn: () =>
      fetchExpenses(categoryFilter !== 'all' ? { category: categoryFilter } : {}),
  });

  const { data: vehData } = useQuery({
    queryKey: ['admin-vehicles-select'],
    queryFn: () => fetchAdminVehicles(),
  });

  const createMutation = useMutation({
    mutationFn: (values: Record<string, any>) => createExpense(values),
    onSuccess: () => {
      message.success('Vehicle expense recorded');
      queryClient.invalidateQueries({ queryKey: ['admin-expenses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['admin-reports-overview'] });
      setModalOpen(false);
      form.resetFields();
    },
    onError: (err: any) => message.error(err?.message || 'Could not record expense'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: () => {
      message.success('Expense deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-expenses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Vehicle Expenses & Reconditioning Costs
          </Typography.Title>
          <Typography.Text type="secondary">
            Track mechanical, detailing, inspection, transport, and holding expenses per vehicle
          </Typography.Text>
        </div>
        {canModify && (
          <Button type="primary" icon={<Plus size={16} />} onClick={() => setModalOpen(true)}>
            Record Vehicle Expense
          </Button>
        )}
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <Select
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="w-48"
            options={[
              { value: 'all', label: 'All Categories' },
              ...CATEGORIES.map((c) => ({ value: c, label: formatEnumLabel(c) })),
            ]}
          />
          <Statistic
            title="Filtered Expense Total"
            value={expData?.meta.totalAmount ?? 0}
            formatter={(v) => formatCurrency(Number(v))}
          />
        </div>

        <Table
          loading={isLoading}
          dataSource={expData?.data || []}
          rowKey="documentId"
          scroll={{ x: 800 }}
          columns={[
            { title: 'Date', dataIndex: 'expenseDate', width: 120 },
            {
              title: 'Vehicle',
              render: (_: any, r: any) =>
                r.vehicle ? `${r.vehicle.stockNumber} — ${r.vehicle.title}` : '—',
            },
            { title: 'Description', dataIndex: 'title' },
            {
              title: 'Category',
              dataIndex: 'category',
              render: (c: string) => <Tag>{formatEnumLabel(c)}</Tag>,
            },
            { title: 'Vendor', dataIndex: 'vendorName', render: (v: string) => v || '—' },
            {
              title: 'Amount',
              dataIndex: 'amount',
              align: 'right',
              render: (v: number) => <span className="font-bold">{formatCurrency(v)}</span>,
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => (
                <Tag color={s === 'paid' || s === 'approved' ? 'green' : 'default'}>
                  {formatEnumLabel(s)}
                </Tag>
              ),
            },
            {
              title: 'Action',
              width: 80,
              render: (_: any, r: any) =>
                canModify ? (
                  <Popconfirm
                    title="Delete expense?"
                    onConfirm={() => deleteMutation.mutate(r.documentId)}
                  >
                    <Button size="small" danger icon={<Trash2 size={14} />} />
                  </Popconfirm>
                ) : null,
            },
          ]}
        />
      </Card>

      <Modal
        title="Record Vehicle Expense"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            category: 'reconditioning',
            status: 'approved',
            expenseDate: new Date().toISOString().slice(0, 10),
          }}
          onFinish={(v) => createMutation.mutate(v)}
        >
          <Form.Item name="vehicleDocumentId" label="Vehicle" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={(vehData?.data || []).map((v) => ({
                value: v.documentId,
                label: `${v.stockNumber} — ${v.title}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="title" label="Expense Description" rules={[{ required: true }]}>
            <Input placeholder="e.g. Ceramic Coat & Paint Correction" />
          </Form.Item>
          <Space className="w-full" size="middle">
            <Form.Item name="category" label="Category" rules={[{ required: true }]}>
              <Select
                className="!w-44"
                options={CATEGORIES.map((c) => ({ value: c, label: formatEnumLabel(c) }))}
              />
            </Form.Item>
            <Form.Item name="amount" label="Amount (AUD)" rules={[{ required: true }]}>
              <InputNumber min={0} className="!w-36" />
            </Form.Item>
            <Form.Item name="expenseDate" label="Date" rules={[{ required: true }]}>
              <Input type="date" />
            </Form.Item>
          </Space>
          <Form.Item name="vendorName" label="Vendor / Workshop">
            <Input placeholder="Prestige Auto Spa" />
          </Form.Item>
          <Form.Item name="invoiceNumber" label="Invoice Reference">
            <Input placeholder="INV-2026-101" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
