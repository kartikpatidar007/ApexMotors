'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Form, Input, Modal, Space, Table, Tag, Typography } from 'antd';
import { Edit, Plus, Search } from 'lucide-react';
import { createCustomer, fetchCustomers, updateCustomer } from '@/services/api';
import type { CustomerRecord } from '@/types/dealership';

export default function AdminCustomersPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-customers', search],
    queryFn: () => fetchCustomers(search ? { search } : {}),
  });

  const saveMutation = useMutation({
    mutationFn: (values: Record<string, any>) =>
      editing ? updateCustomer(editing.documentId, values) : createCustomer(values),
    onSuccess: () => {
      message.success(editing ? 'Customer updated' : 'Customer created');
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      setModalOpen(false);
      setEditing(null);
      form.resetFields();
    },
    onError: (err: any) => message.error(err?.message || 'Could not save customer'),
  });

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (customer: CustomerRecord) => {
    setEditing(customer);
    form.setFieldsValue(customer);
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Customers CRM Directory
          </Typography.Title>
          <Typography.Text type="secondary">
            Unified buyer records deduplicated across enquiries, test drives, holds, and sales
          </Typography.Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={openCreate}>
          Add Customer
        </Button>
      </div>

      <Card>
        <div className="mb-4">
          <Input
            prefix={<Search size={15} className="text-slate-400" />}
            placeholder="Search customer by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sm:max-w-xs"
            allowClear
          />
        </div>

        <Table
          loading={isLoading}
          dataSource={data?.data || []}
          rowKey="documentId"
          scroll={{ x: 900 }}
          columns={[
            {
              title: 'Customer',
              render: (_: any, r: CustomerRecord) => (
                <div>
                  <div className="font-semibold text-slate-900">{r.fullName}</div>
                  <div className="text-xs text-slate-500">
                    {r.email} {r.phone ? `• ${r.phone}` : ''}
                  </div>
                </div>
              ),
            },
            {
              title: 'Activity',
              render: (_: any, r: CustomerRecord) => (
                <Space wrap>
                  <Tag color="blue">{r.enquiries?.length ?? 0} Enquiries</Tag>
                  <Tag color="purple">{r.testDrives?.length ?? 0} Test Drives</Tag>
                  <Tag color="gold">{r.reservations?.length ?? 0} Holds</Tag>
                  <Tag color="green">{r.sales?.length ?? 0} Sales</Tag>
                </Space>
              ),
            },
            {
              title: 'Source',
              dataIndex: 'source',
              render: (s: string) => <Tag>{s || 'website'}</Tag>,
            },
            {
              title: 'Address',
              dataIndex: 'address',
              render: (a: string) => <span className="text-xs text-slate-600">{a || '—'}</span>,
            },
            {
              title: 'Action',
              width: 80,
              render: (_: any, r: CustomerRecord) => (
                <Button size="small" icon={<Edit size={14} />} onClick={() => openEdit(r)} />
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editing ? `Edit Customer: ${editing.fullName}` : 'Add Customer Record'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(v) => saveMutation.mutate(v)}>
          <Form.Item name="fullName" label="Full Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
            <Input disabled={Boolean(editing)} />
          </Form.Item>
          <Form.Item name="phone" label="Phone">
            <Input />
          </Form.Item>
          <Form.Item name="address" label="Address">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="notes" label="CRM Notes">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
