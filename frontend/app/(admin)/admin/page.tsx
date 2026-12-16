'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, Col, Progress, Row, Spin, Statistic, Table, Tag, Typography } from 'antd';
import { fetchReportsOverview } from '@/services/api';
import { formatCurrency, formatEnumLabel } from '@/lib/formatters';

const STATUS_COLORS: Record<string, string> = {
  available: 'green',
  reserved: 'gold',
  sold: 'blue',
  in_prep: 'purple',
  draft: 'default',
  archived: 'default',
};

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports-overview'],
    queryFn: () => fetchReportsOverview(),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <Spin size="large" />
      </div>
    );
  }

  const overview = data?.data;
  const kpis = overview?.kpis;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Dealership Executive Dashboard
          </Typography.Title>
          <Typography.Text type="secondary">
            Real-time inventory valuation, sales profit, leads, and showroom operations
          </Typography.Text>
        </div>
        <Link
          href="/admin/reports"
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Open Full Reports & CSV Export
        </Link>
      </div>

      {/* Primary Financial & Operational KPIs */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Realized Sales Revenue"
              value={kpis?.totalRevenue ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
            />
            <div className="mt-2 text-xs text-slate-500">
              {kpis?.totalSalesCount ?? 0} completed vehicle sales
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Realized Gross Profit"
              value={kpis?.totalGrossProfit ?? 0}
              valueStyle={{ color: '#059669' }}
              formatter={(v) => formatCurrency(Number(v))}
            />
            <div className="mt-2 text-xs text-slate-500">
              Avg Margin: {kpis?.averageProfitMarginPercent ?? 0}%
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Active Inventory Retail Value"
              value={kpis?.inventoryRetailValue ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
            />
            <div className="mt-2 text-xs text-slate-500">
              Cost Basis: {formatCurrency(kpis?.inventoryCostBasis ?? 0)}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Open Showroom Leads"
              value={(kpis?.newEnquiriesCount ?? 0) + (kpis?.pendingTestDrivesCount ?? 0)}
            />
            <div className="mt-2 text-xs text-slate-500">
              {kpis?.newEnquiriesCount ?? 0} new enquiries • {kpis?.activeReservationsCount ?? 0}{' '}
              active holds
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* Inventory by Status */}
        <Col xs={24} lg={10}>
          <Card title="Inventory Mix & Valuation" className="h-full">
            <div className="space-y-4">
              {(overview?.inventoryByStatus || []).map((row) => {
                const pct =
                  kpis && kpis.totalVehicles > 0
                    ? Math.round((row.count / kpis.totalVehicles) * 100)
                    : 0;
                return (
                  <div key={row.status} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span>
                        <Tag color={STATUS_COLORS[row.status] || 'default'}>
                          {formatEnumLabel(row.status)}
                        </Tag>
                        {row.count} vehicles
                      </span>
                      <span className="font-semibold">{formatCurrency(row.retailValue)}</span>
                    </div>
                    <Progress percent={pct} showInfo={false} strokeColor="#059669" size="small" />
                  </div>
                );
              })}
            </div>
          </Card>
        </Col>

        {/* Expense Breakdown */}
        <Col xs={24} lg={14}>
          <Card title="Vehicle Expenses by Category" className="h-full">
            <Table
              dataSource={overview?.expensesByCategory || []}
              rowKey="category"
              pagination={false}
              size="small"
              columns={[
                {
                  title: 'Category',
                  dataIndex: 'category',
                  render: (val: string) => <Tag>{formatEnumLabel(val)}</Tag>,
                },
                { title: 'Entries', dataIndex: 'count' },
                {
                  title: 'Total Spend',
                  dataIndex: 'totalAmount',
                  align: 'right',
                  render: (val: number) => (
                    <span className="font-semibold">{formatCurrency(val)}</span>
                  ),
                },
              ]}
            />
          </Card>
        </Col>
      </Row>

      {/* Vehicle-Level Gross Profit Table */}
      <Card title="Vehicle-Level Gross Profit & Days in Stock">
        <Table
          dataSource={overview?.vehicleProfitability || []}
          rowKey="documentId"
          scroll={{ x: 900 }}
          pagination={{ pageSize: 8 }}
          columns={[
            { title: 'Stock #', dataIndex: 'stockNumber', width: 130 },
            { title: 'Vehicle', dataIndex: 'title' },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => (
                <Tag color={STATUS_COLORS[s] || 'default'}>{formatEnumLabel(s)}</Tag>
              ),
            },
            {
              title: 'Acquisition',
              dataIndex: 'acquisitionCost',
              align: 'right',
              render: (v: number) => formatCurrency(v),
            },
            {
              title: 'Expenses',
              dataIndex: 'totalExpenses',
              align: 'right',
              render: (v: number) => formatCurrency(v),
            },
            {
              title: 'Retail / Sale',
              align: 'right',
              render: (_: any, r: any) => formatCurrency(r.salePrice ?? r.askingPrice),
            },
            {
              title: 'Gross Profit',
              dataIndex: 'grossProfit',
              align: 'right',
              render: (v: number, r: any) => (
                <span className={v >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                  {formatCurrency(v)} {!r.isRealized && '(Est.)'}
                </span>
              ),
            },
            {
              title: 'Margin',
              dataIndex: 'profitMarginPercent',
              align: 'right',
              render: (v: number) => `${v}%`,
            },
            {
              title: 'Days',
              dataIndex: 'daysInStock',
              align: 'right',
              render: (d: number | null) => (d !== null ? `${d}d` : '—'),
            },
          ]}
        />
      </Card>
    </div>
  );
}
