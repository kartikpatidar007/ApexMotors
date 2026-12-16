'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Statistic,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import { Plus } from 'lucide-react';
import { cancelSale, completeSale, fetchAdminVehicles, fetchSales } from '@/services/api';
import { useAdminAuth } from '@/features/admin/AdminAuthContext';
import {
  computeSaleBalance,
  computeSalePaid,
  formatCurrency,
  formatEnumLabel,
} from '@/lib/formatters';
import type { Sale } from '@/types/dealership';

export default function AdminSalesPage() {
  const { message } = App.useApp();
  const { hasRole } = useAdminAuth();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const canCompleteSale = hasRole(['owner', 'sales_manager']);
  const isOwner = hasRole(['owner']);

  const { data: salesData, isLoading } = useQuery({
    queryKey: ['admin-sales'],
    queryFn: () => fetchSales(),
  });

  const { data: vehData } = useQuery({
    queryKey: ['admin-vehicles-for-sale'],
    queryFn: () => fetchAdminVehicles(),
  });

  const sellableVehicles = useMemo(
    () => (vehData?.data || []).filter((v) => !['sold', 'archived'].includes(v.status)),
    [vehData]
  );

  const selectedVehicleId = Form.useWatch('vehicleDocumentId', form);
  const salePrice = Form.useWatch('salePrice', form) ?? 0;
  const discountAmount = Form.useWatch('discountAmount', form) ?? 0;
  const feesAndTaxes = Form.useWatch('feesAndTaxes', form) ?? 0;
  const tradeInAllowance = Form.useWatch('tradeInAllowance', form) ?? 0;
  const depositApplied = Form.useWatch('depositApplied', form) ?? 0;

  const selectedVehicle = useMemo(
    () => sellableVehicles.find((v) => v.documentId === selectedVehicleId),
    [sellableVehicles, selectedVehicleId]
  );

  const previewProfit = useMemo(() => {
    const netVehicleRevenue = Math.max(0, Number(salePrice) - Number(discountAmount));
    const acq = Number(selectedVehicle?.acquisitionCost ?? 0);
    const exp = Number(selectedVehicle?.totalExpenses ?? 0);
    const grossProfit = netVehicleRevenue - (acq + exp);
    const netDue = Math.max(
      0,
      netVehicleRevenue + Number(feesAndTaxes) - Number(tradeInAllowance) - Number(depositApplied)
    );
    return { acq, exp, grossProfit, netDue };
  }, [selectedVehicle, salePrice, discountAmount, feesAndTaxes, tradeInAllowance, depositApplied]);

  const completeMutation = useMutation({
    mutationFn: (values: Record<string, any>) => completeSale(values),
    onSuccess: () => {
      message.success('Sale completed! Vehicle marked Sold and gross profit recorded.');
      queryClient.invalidateQueries({ queryKey: ['admin-sales'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['admin-reports-overview'] });
      setModalOpen(false);
      form.resetFields();
    },
    onError: (err: any) => message.error(err?.message || 'Could not complete sale'),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelSale(id),
    onSuccess: () => {
      message.success('Sale cancelled and vehicle returned to Available');
      queryClient.invalidateQueries({ queryKey: ['admin-sales'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Vehicle Sales & Profit Realization
          </Typography.Title>
          <Typography.Text type="secondary">
            Complete vehicle sales transactionally with snapshotted acquisition cost & expenses
          </Typography.Text>
        </div>
        {canCompleteSale && (
          <Button type="primary" icon={<Plus size={16} />} onClick={() => setModalOpen(true)}>
            Complete Vehicle Sale
          </Button>
        )}
      </div>

      <Card>
        <Table
          loading={isLoading}
          dataSource={salesData?.data || []}
          rowKey="documentId"
          scroll={{ x: 1100 }}
          columns={[
            {
              title: 'Sale #',
              dataIndex: 'saleNumber',
              render: (v: string) => <span className="font-mono text-xs font-bold">{v}</span>,
            },
            { title: 'Date', dataIndex: 'saleDate', width: 115 },
            {
              title: 'Vehicle',
              render: (_: any, r: Sale) =>
                r.vehicle ? `${r.vehicle.stockNumber} — ${r.vehicle.title}` : '—',
            },
            {
              title: 'Customer',
              render: (_: any, r: Sale) => (
                <div>
                  <div className="font-semibold">{r.customerName}</div>
                  <div className="text-xs text-slate-500">{r.customerEmail}</div>
                </div>
              ),
            },
            {
              title: 'Sale Price',
              dataIndex: 'salePrice',
              align: 'right',
              render: (v: number) => formatCurrency(v),
            },
            {
              title: 'Paid',
              align: 'right',
              render: (_: any, r: Sale) => formatCurrency(computeSalePaid(r)),
            },
            {
              title: 'Balance Due',
              align: 'right',
              render: (_: any, r: Sale) => {
                const bal = computeSaleBalance(r);
                return (
                  <span className={bal === 0 ? 'font-semibold text-emerald-700' : 'font-bold text-amber-700'}>
                    {formatCurrency(bal)}
                  </span>
                );
              },
            },
            {
              title: 'Cost + Expenses',
              align: 'right',
              render: (_: any, r: Sale) =>
                formatCurrency((r.acquisitionCostSnapshot || 0) + (r.totalExpensesSnapshot || 0)),
            },
            {
              title: 'Gross Profit',
              dataIndex: 'grossProfit',
              align: 'right',
              render: (v: number, r: Sale) => (
                <span className={v >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                  {formatCurrency(v)} ({r.profitMarginPercent}%)
                </span>
              ),
            },
            {
              title: 'Payment',
              dataIndex: 'paymentStatus',
              render: (p: string) => (
                <Tag color={p === 'paid' ? 'green' : p === 'partial' ? 'gold' : 'default'}>
                  {formatEnumLabel(p)}
                </Tag>
              ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => (
                <Tag color={s === 'completed' ? 'blue' : 'red'}>{formatEnumLabel(s)}</Tag>
              ),
            },
            {
              title: 'Action',
              render: (_: any, r: Sale) =>
                isOwner && r.status === 'completed' ? (
                  <Popconfirm
                    title="Cancel this sale and restore vehicle to Available?"
                    onConfirm={() => cancelMutation.mutate(r.documentId)}
                  >
                    <Button size="small" danger>
                      Cancel
                    </Button>
                  </Popconfirm>
                ) : null,
            },
          ]}
        />
      </Card>

      <Modal
        title="Complete Vehicle Sale (Transactional)"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={completeMutation.isPending}
        width={720}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            saleDate: new Date().toISOString().slice(0, 10),
            discountAmount: 0,
            tradeInAllowance: 0,
            feesAndTaxes: 0,
            depositApplied: 0,
            initialPaymentAmount: 0,
            paymentMethod: 'bank_transfer',
          }}
          onFinish={(v) => completeMutation.mutate(v)}
        >
          <Form.Item name="vehicleDocumentId" label="Select Vehicle" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              onChange={(docId) => {
                const veh = sellableVehicles.find((x) => x.documentId === docId);
                if (veh) {
                  form.setFieldsValue({
                    salePrice: veh.price,
                    depositApplied: veh.status === 'reserved' ? veh.reservationDepositAmount : 0,
                  });
                }
              }}
              options={sellableVehicles.map((v) => ({
                value: v.documentId,
                label: `${v.stockNumber} — ${v.title} (${formatCurrency(v.price)} | ${formatEnumLabel(v.status)})`,
              }))}
            />
          </Form.Item>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="customerName" label="Buyer Full Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="customerEmail" label="Buyer Email" rules={[{ required: true }]}>
                <Input type="email" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="customerPhone" label="Buyer Phone" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="salePrice" label="Agreed Sale Price" rules={[{ required: true }]}>
                <InputNumber min={0} className="!w-full" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="discountAmount" label="Discount">
                <InputNumber min={0} className="!w-full" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="feesAndTaxes" label="Stamp Duty / Rego Fees">
                <InputNumber min={0} className="!w-full" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={8}>
              <Form.Item name="tradeInAllowance" label="Trade-In Allowance">
                <InputNumber min={0} className="!w-full" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="depositApplied" label="Deposit Applied">
                <InputNumber min={0} className="!w-full" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="initialPaymentAmount" label="Settlement Received Now">
                <InputNumber min={0} className="!w-full" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={10}>
              <Form.Item name="paymentMethod" label="Settlement Method">
                <Select
                  options={['bank_transfer', 'finance', 'cash', 'mixed'].map((v) => ({
                    value: v,
                    label: formatEnumLabel(v),
                  }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="saleDate" label="Sale Date" rules={[{ required: true }]}>
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="markDelivered" label="Mark Delivered" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>

          {selectedVehicle && (
            <>
              <Divider className="!my-3" />
              <Alert
                type="info"
                message={
                  <Row gutter={16}>
                    <Col span={6}>
                      <Statistic
                        title="Acquisition"
                        value={previewProfit.acq}
                        formatter={(v) => formatCurrency(Number(v))}
                      />
                    </Col>
                    <Col span={6}>
                      <Statistic
                        title="Expenses"
                        value={previewProfit.exp}
                        formatter={(v) => formatCurrency(Number(v))}
                      />
                    </Col>
                    <Col span={6}>
                      <Statistic
                        title="Net Due"
                        value={previewProfit.netDue}
                        formatter={(v) => formatCurrency(Number(v))}
                      />
                    </Col>
                    <Col span={6}>
                      <Statistic
                        title="Realized Gross Profit"
                        value={previewProfit.grossProfit}
                        valueStyle={{
                          color: previewProfit.grossProfit >= 0 ? '#059669' : '#dc2626',
                        }}
                        formatter={(v) => formatCurrency(Number(v))}
                      />
                    </Col>
                  </Row>
                }
              />
            </>
          )}
        </Form>
      </Modal>
    </div>
  );
}
