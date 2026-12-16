'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Col, Input, Row, Space, Statistic, Table, Tag, Typography } from 'antd';
import { Download } from 'lucide-react';
import { fetchReportsOverview, getClientToken, getStrapiBaseUrl } from '@/services/api';
import { formatCurrency, formatEnumLabel } from '@/lib/formatters';

export default function AdminReportsPage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports-full', fromDate, toDate],
    queryFn: () =>
      fetchReportsOverview({
        ...(fromDate ? { from: fromDate } : {}),
        ...(toDate ? { to: toDate } : {}),
      }),
  });

  const handleDownloadCsv = async () => {
    const token = getClientToken();
    const res = await fetch(`${getStrapiBaseUrl()}/api/reports/export-sales-csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dealership-sales-profit-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const overview = data?.data;
  const kpis = overview?.kpis;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-0">
            Dealership Financial & Operational Reports
          </Typography.Title>
          <Typography.Text type="secondary">
            Monthly sales revenue, cost of goods sold, vehicle-level gross profit, and conversion KPIs
          </Typography.Text>
        </div>

        <Space wrap>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-36"
          />
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-36"
          />
          <Button type="primary" icon={<Download size={15} />} onClick={handleDownloadCsv}>
            Export Sales CSV
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8} lg={4}>
          <Card>
            <Statistic title="Units Sold" value={kpis?.totalSalesCount ?? 0} />
          </Card>
        </Col>
        <Col xs={24} sm={8} lg={5}>
          <Card>
            <Statistic
              title="Total Revenue"
              value={kpis?.totalRevenue ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8} lg={5}>
          <Card>
            <Statistic
              title="COGS + Reconditioning"
              value={kpis?.totalCostOfGoodsSold ?? 0}
              formatter={(v) => formatCurrency(Number(v))}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={5}>
          <Card>
            <Statistic
              title="Net Realized Profit"
              value={kpis?.totalGrossProfit ?? 0}
              valueStyle={{ color: '#059669' }}
              formatter={(v) => formatCurrency(Number(v))}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={5}>
          <Card>
            <Statistic
              title="Avg Days in Stock"
              value={kpis?.averageDaysInStock ?? 0}
              suffix="days"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="Monthly Sales & Profit Performance" loading={isLoading}>
            <Table
              dataSource={overview?.monthlySales || []}
              rowKey="month"
              pagination={false}
              columns={[
                { title: 'Month', dataIndex: 'month' },
                { title: 'Units Sold', dataIndex: 'salesCount' },
                {
                  title: 'Revenue',
                  dataIndex: 'revenue',
                  align: 'right',
                  render: (v: number) => formatCurrency(v),
                },
                {
                  title: 'Cost Basis',
                  dataIndex: 'costBasis',
                  align: 'right',
                  render: (v: number) => formatCurrency(v),
                },
                {
                  title: 'Gross Profit',
                  dataIndex: 'grossProfit',
                  align: 'right',
                  render: (v: number) => (
                    <span className="font-bold text-emerald-700">{formatCurrency(v)}</span>
                  ),
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card title="Lead Conversion & Funnel" loading={isLoading}>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b">
                <span>Total Customer Enquiries</span>
                <span className="font-bold">{kpis?.totalEnquiriesCount ?? 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Total Test Drive Bookings</span>
                <span className="font-bold">{kpis?.totalTestDrivesCount ?? 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Active Vehicle Holds</span>
                <span className="font-bold">{kpis?.activeReservationsCount ?? 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Total Expense Spend</span>
                <span className="font-bold">{formatCurrency(kpis?.totalExpenses ?? 0)}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Sales Settlement Collected</span>
                <span className="font-bold text-emerald-700">
                  {formatCurrency(kpis?.totalSalesCollected ?? 0)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Outstanding Sale Receivables</span>
                <span className="font-bold text-amber-700">
                  {formatCurrency(kpis?.totalOutstandingReceivables ?? 0)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span>Enquiry-to-Sale Conversion</span>
                <Tag color="green" className="font-bold">
                  {kpis?.conversionRatePercent ?? 0}%
                </Tag>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <Card title="Per-Vehicle Financial Breakdown" loading={isLoading}>
        <Table
          dataSource={overview?.vehicleProfitability || []}
          rowKey="documentId"
          scroll={{ x: 950 }}
          columns={[
            { title: 'Stock #', dataIndex: 'stockNumber' },
            { title: 'Vehicle', dataIndex: 'title' },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (s: string) => <Tag>{formatEnumLabel(s)}</Tag>,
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
              title: 'Total Cost',
              dataIndex: 'totalCostBasis',
              align: 'right',
              render: (v: number) => formatCurrency(v),
            },
            {
              title: 'Gross Profit',
              dataIndex: 'grossProfit',
              align: 'right',
              render: (v: number, r: any) => (
                <span className={v >= 0 ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                  {formatCurrency(v)} {!r.isRealized && '(Projected)'}
                </span>
              ),
            },
            {
              title: 'Margin',
              dataIndex: 'profitMarginPercent',
              align: 'right',
              render: (v: number) => `${v}%`,
            },
          ]}
        />
      </Card>
    </div>
  );
}
