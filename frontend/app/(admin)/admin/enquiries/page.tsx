'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Card, Input, Modal, Select, Table, Tag, Typography } from 'antd';
import { fetchEnquiries, updateEnquiry } from '@/services/api';
import { formatEnumLabel } from '@/lib/formatters';
import type { Enquiry } from '@/types/dealership';

const STATUS_COLORS: Record<string, string> = {
  new: 'red',
  contacted: 'blue',
  qualified: 'gold',
  converted: 'green',
  closed: 'default',
};

export default function AdminEnquiriesPage() {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [notesModal, setNotesModal] = useState<Enquiry | null>(null);
  const [notesValue, setNotesValue] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-enquiries', statusFilter],
    queryFn: () => fetchEnquiries(statusFilter !== 'all' ? { status: statusFilter } : {}),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, any> }) =>
      updateEnquiry(id, payload),
    onSuccess: () => {
      message.success('Enquiry updated');
      queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
      setNotesModal(null);
    },
    onError: (err: any) => message.error(err?.message || 'Update failed'),
  });

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-0">
          Customer Enquiries
        </Typography.Title>
        <Typography.Text type="secondary">
          Track inbound vehicle, finance, and trade-in enquiries through conversion
        </Typography.Text>
      </div>

      <Card>
        <div className="mb-4">
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-48"
            options={[
              { value: 'all', label: 'All Enquiries' },
              { value: 'new', label: 'New' },
              { value: 'contacted', label: 'Contacted' },
              { value: 'qualified', label: 'Qualified' },
              { value: 'converted', label: 'Converted' },
              { value: 'closed', label: 'Closed' },
            ]}
          />
        </div>

        <Table
          loading={isLoading}
          dataSource={data?.data || []}
          rowKey="documentId"
          scroll={{ x: 900 }}
          columns={[
            {
              title: 'Ref',
              dataIndex: 'referenceCode',
              render: (v: string) => <span className="font-mono text-xs font-semibold">{v}</span>,
            },
            {
              title: 'Customer',
              render: (_: any, r: Enquiry) => (
                <div>
                  <div className="font-semibold">{r.customerName}</div>
                  <div className="text-xs text-slate-500">
                    {r.customerEmail} • {r.customerPhone}
                  </div>
                </div>
              ),
            },
            {
              title: 'Type',
              dataIndex: 'enquiryType',
              render: (t: string) => <Tag>{formatEnumLabel(t)}</Tag>,
            },
            {
              title: 'Vehicle',
              render: (_: any, r: Enquiry) =>
                r.vehicle ? `${r.vehicle.stockNumber} (${r.vehicle.title})` : 'General',
            },
            {
              title: 'Message',
              dataIndex: 'message',
              width: 260,
              render: (m: string) => <span className="text-xs text-slate-600 line-clamp-2">{m}</span>,
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string, r: Enquiry) => (
                <Select
                  size="small"
                  value={s}
                  className="w-32"
                  onChange={(val) =>
                    updateMutation.mutate({ id: r.documentId, payload: { status: val } })
                  }
                  options={['new', 'contacted', 'qualified', 'converted', 'closed'].map((v) => ({
                    value: v,
                    label: formatEnumLabel(v),
                  }))}
                />
              ),
            },
            {
              title: 'Notes',
              render: (_: any, r: Enquiry) => (
                <button
                  type="button"
                  onClick={() => {
                    setNotesModal(r);
                    setNotesValue(r.internalNotes || '');
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  {r.internalNotes ? 'Edit Notes' : 'Add Note'}
                </button>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={`Internal Notes — ${notesModal?.referenceCode}`}
        open={Boolean(notesModal)}
        onCancel={() => setNotesModal(null)}
        onOk={() =>
          notesModal &&
          updateMutation.mutate({
            id: notesModal.documentId,
            payload: { internalNotes: notesValue },
          })
        }
        confirmLoading={updateMutation.isPending}
      >
        <p className="text-xs text-slate-500 mb-2">Customer message: {notesModal?.message}</p>
        <Input.TextArea
          rows={4}
          value={notesValue}
          onChange={(e) => setNotesValue(e.target.value)}
          placeholder="Log call summary, trade-in appraisal, or follow-up steps..."
        />
      </Modal>
    </div>
  );
}
