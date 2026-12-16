'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import { Plus } from 'lucide-react';
import { fetchAdminVehicles, fetchPayments, fetchSales, recordPayment } from '@/services/api';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import { computeSaleBalance, formatCurrency, formatEnumLabel } from '@/lib/formatters';

const STATUS_COLORS: Record<string, string> = {
  succeeded: 'green',
  pending: 'gold',
  failed: 'red',
  refunded: 'default',
};

export default function AdminPaymentsPage() {
  const { message } = App.useApp();
  const { hasRole } = useAdminAuth();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [form] = Form.useForm();

  const canRecord = hasRole(['owner', 'sales_manager', 'accountant']);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payments', statusFilter, methodFilter, typeFilter],
    queryFn: () =>
      fetchPayments({
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        ...(methodFilter !== 'all' ? { paymentMethod: methodFilter } : {}),
        ...(typeFilter !== 'all' ? { paymentType: typeFilter } : {}),
      }),
  });

  const { data: salesData } = useQuery({
    queryKey: ['admin-sales'],
    queryFn: () => fetchSales(),
  });

  const { data: vehData } = useQuery({
    queryKey: ['admin-vehicles-select'],
    queryFn: () => fetchAdminVehicles(),
  });

  const openSalesWithBalance = useMemo(
    () =>
      (salesData?.data || []).filter((s) => {
        if (s.status !== 'completed') return false;
        return computeSaleBalance(s) > 0;
      }),
    [salesData]
  );

  const totalOutstandingReceivables = useMemo(
    () => openSalesWithBalance.reduce((acc, s) => acc + computeSaleBalance(s), 0),
    [openSalesWithBalance]
  );

  const createMutation = useMutation({
    mutationFn: (values: Record<string, any>) => recordPayment(values),
    onSuccess: () => {
      message.success('Payment recorded and sale balance updated');
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-sales'] });
      queryClient.invalidateQueries({ queryKey: ['admin-reports-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-reports-full'] });
      setModalOpen(false);
      form.resetFields();
    },
    onError: (err: any) => message.error(err?.message || 'Failed to record payment'),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Deposits & Payments Ledger
          </Typography.Title>
          <Typography.Text type="secondary">
            Track Stripe holds, cash receipts, bank transfers, and remaining balances on sales
          </Typography.Text>
        </div>
        {canRecord && (
          <Button type="primary" icon={<Plus size={16} />} onClick={() => setModalOpen(true)}>
            Record Payment
          </Button>
        )}
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Net Succeeded Receipts"
              value={data?.meta.totalSucceeded ?? 0}
              valueStyle={{ color: '#059669' }}
              formatter={(v) => formatCurrency(Number(v))}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Cash Collected"
              value={data?.meta.byMethod?.cash ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Stripe Holds Collected"
              value={data?.meta.byMethod?.stripe ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Outstanding Sale Balance"
              value={totalOutstandingReceivables}
              valueStyle={{ color: totalOutstandingReceivables > 0 ? '#d97706' : '#059669' }}
              formatter={(v) => formatCurrency(Number(v))}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Space wrap className="mb-4">
          <Select
            value={methodFilter}
            onChange={setMethodFilter}
            className="w-44"
            options={[
              { value: 'all', label: 'All Methods' },
              { value: 'cash', label: 'Cash' },
              { value: 'stripe', label: 'Stripe' },
              { value: 'bank_transfer', label: 'Bank Transfer' },
              { value: 'card_terminal', label: 'Card Terminal' },
              { value: 'finance_disbursement', label: 'Finance Disbursement' },
            ]}
          />
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            className="w-44"
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'reservation_deposit', label: 'Reservation Deposit' },
              { value: 'down_payment', label: 'Down Payment' },
              { value: 'balance_payment', label: 'Balance Payment' },
              { value: 'full_payment', label: 'Full Payment' },
              { value: 'refund', label: 'Refund' },
            ]}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-36"
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'succeeded', label: 'Succeeded' },
              { value: 'pending', label: 'Pending' },
              { value: 'refunded', label: 'Refunded' },
              { value: 'failed', label: 'Failed' },
            ]}
          />
        </Space>

        <Table
          loading={isLoading}
          dataSource={data?.data || []}
          rowKey="documentId"
          scroll={{ x: 950 }}
          columns={[
            {
              title: 'Reference',
              dataIndex: 'paymentReference',
              render: (v: string) => <span className="font-mono text-xs font-semibold">{v}</span>,
            },
            {
              title: 'Customer',
              render: (_: any, r: any) => r.customerName || r.customerEmail || '—',
            },
            {
              title: 'Type',
              dataIndex: 'paymentType',
              render: (t: string) => <Tag>{formatEnumLabel(t)}</Tag>,
            },
            {
              title: 'Method',
              dataIndex: 'paymentMethod',
              render: (m: string) => formatEnumLabel(m),
            },
            {
              title: 'Vehicle / Sale',
              render: (_: any, r: any) => (
                <div className="text-xs">
                  {r.vehicle && <div>{r.vehicle.stockNumber}</div>}
                  {r.sale && <div className="text-slate-500">{r.sale.saleNumber}</div>}
                </div>
              ),
            },
            {
              title: 'Amount',
              dataIndex: 'amount',
              align: 'right',
              render: (v: number, r: any) => (
                <span className={r.paymentType === 'refund' ? 'font-bold text-red-600' : 'font-bold'}>
                  {r.paymentType === 'refund' ? `-${formatCurrency(v)}` : formatCurrency(v)}
                </span>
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
              title: 'Paid At',
              dataIndex: 'paidAt',
              render: (d: string) => (d ? new Date(d).toLocaleDateString() : '—'),
            },
          ]}
        />
      </Card>

      <Modal
        title="Record Customer Payment"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createMutation.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            paymentType: 'balance_payment',
            paymentMethod: 'bank_transfer',
            status: 'succeeded',
          }}
          onFinish={(v) => createMutation.mutate(v)}
        >
          <Space className="w-full" size="middle">
            <Form.Item name="paymentType" label="Payment Type" rules={[{ required: true }]}>
              <Select
                className="!w-48"
                options={[
                  'reservation_deposit',
                  'down_payment',
                  'balance_payment',
                  'full_payment',
                  'refund',
                ].map((v) => ({ value: v, label: formatEnumLabel(v) }))}
              />
            </Form.Item>
            <Form.Item name="paymentMethod" label="Method" rules={[{ required: true }]}>
              <Select
                className="!w-48"
                options={[
                  'bank_transfer',
                  'card_terminal',
                  'cash',
                  'finance_disbursement',
                  'stripe',
                ].map((v) => ({ value: v, label: formatEnumLabel(v) }))}
              />
            </Form.Item>
          </Space>

          <Form.Item name="saleDocumentId" label="Link to Open Sale (Auto-reduces Remaining Balance)">
            <Select
              allowClear
              placeholder="Select sale with remaining balance..."
              onChange={(saleDocId) => {
                const selectedSale = (salesData?.data || []).find(
                  (s) => s.documentId === saleDocId
                );
                if (selectedSale) {
                  const bal = computeSaleBalance(selectedSale);
                  form.setFieldsValue({
                    amount: bal > 0 ? bal : undefined,
                    customerName: selectedSale.customerName,
                    customerEmail: selectedSale.customerEmail,
                    vehicleDocumentId: selectedSale.vehicle?.documentId,
                  });
                }
              }}
              options={openSalesWithBalance.map((s) => {
                const bal = computeSaleBalance(s);
                return {
                  value: s.documentId,
                  label: `${s.saleNumber} — ${s.customerName} (Balance Due: ${formatCurrency(bal)} of ${formatCurrency(s.netAmountDue)})`,
                };
              })}
            />
          </Form.Item>

          <Form.Item name="amount" label="Amount (AUD)" rules={[{ required: true }]}>
            <InputNumber min={1} className="!w-full" />
          </Form.Item>

          <Form.Item name="vehicleDocumentId" label="Vehicle">
            <Select
              allowClear
              options={(vehData?.data || []).map((v) => ({
                value: v.documentId,
                label: `${v.stockNumber} — ${v.title}`,
              }))}
            />
          </Form.Item>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="customerName" label="Customer Name">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="customerEmail" label="Customer Email">
                <Input type="email" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="notes" label="Reference / Receipt Notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
