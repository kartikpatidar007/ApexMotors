'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import { Plus } from 'lucide-react';
import { createStaffUser, fetchStaffUsers, updateStaffUser } from '@/services/api';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { formatEnumLabel } from '@/lib/formatters';
import type { StaffRole, StaffUser } from '@/types/dealership';

const ROLES: StaffRole[] = ['owner', 'sales_manager', 'inventory_manager', 'accountant', 'staff'];

export default function AdminStaffPage() {
  const { message } = App.useApp();
  const { hasRole } = useAdminAuth();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const isOwner = hasRole(['owner']);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-staff-users'],
    queryFn: () => fetchStaffUsers(),
    enabled: isOwner,
  });

  const createMutation = useMutation({
    mutationFn: (v: Record<string, any>) => createStaffUser(v),
    onSuccess: () => {
      message.success('Staff account created');
      queryClient.invalidateQueries({ queryKey: ['admin-staff-users'] });
      setModalOpen(false);
      form.resetFields();
    },
    onError: (err: any) => message.error(err?.message || 'Could not create staff user'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Record<string, any> }) =>
      updateStaffUser(id, payload),
    onSuccess: () => {
      message.success('Staff permissions updated');
      queryClient.invalidateQueries({ queryKey: ['admin-staff-users'] });
    },
  });

  if (!isOwner) {
    return (
      <Alert
        type="error"
        showIcon
        message="Owner Access Required"
        description="Only dealership owners can manage staff accounts and role-based access permissions."
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Staff Accounts & Role-Based Access
          </Typography.Title>
          <Typography.Text type="secondary">
            Assign dealership roles (Owner, Sales Manager, Inventory Manager, Accountant, Staff)
          </Typography.Text>
        </div>
        <Button type="primary" icon={<Plus size={16} />} onClick={() => setModalOpen(true)}>
          Add Staff Member
        </Button>
      </div>

      <Card>
        <Table
          loading={isLoading}
          dataSource={data?.data || []}
          rowKey="id"
          scroll={{ x: 850 }}
          columns={[
            {
              title: 'Staff Member',
              render: (_: any, r: StaffUser) => (
                <div>
                  <div className="font-semibold">{r.fullName || r.username}</div>
                  <div className="text-xs text-slate-500">
                    @{r.username} • {r.email}
                  </div>
                </div>
              ),
            },
            { title: 'Department', dataIndex: 'department', render: (d: string) => d || '—' },
            {
              title: 'Staff Role',
              dataIndex: 'staffRole',
              render: (role: StaffRole, r: StaffUser) => (
                <Select
                  size="small"
                  value={role}
                  className="w-44"
                  onChange={(val) =>
                    updateMutation.mutate({ id: r.id, payload: { staffRole: val } })
                  }
                  options={ROLES.map((item) => ({
                    value: item,
                    label: formatEnumLabel(item),
                  }))}
                />
              ),
            },
            {
              title: 'Active',
              dataIndex: 'isActiveStaff',
              render: (active: boolean, r: StaffUser) => (
                <Switch
                  checked={active !== false}
                  onChange={(val) =>
                    updateMutation.mutate({ id: r.id, payload: { isActiveStaff: val } })
                  }
                />
              ),
            },
            {
              title: 'Status',
              render: (_: any, r: StaffUser) => (
                <Tag color={r.blocked || r.isActiveStaff === false ? 'red' : 'green'}>
                  {r.blocked || r.isActiveStaff === false ? 'Disabled' : 'Authorized'}
                </Tag>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="Create Staff Account"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ staffRole: 'staff', department: 'Sales' }}
          onFinish={(v) => createMutation.mutate(v)}
        >
          <Form.Item name="fullName" label="Full Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="username" label="Username" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Work Email" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Initial Password"
            rules={[{ required: true, min: 8 }]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item name="staffRole" label="Role" rules={[{ required: true }]}>
            <Select
              options={ROLES.map((r) => ({ value: r, label: formatEnumLabel(r) }))}
            />
          </Form.Item>
          <Form.Item name="department" label="Department">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
