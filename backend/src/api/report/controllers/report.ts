import type { Core } from '@strapi/strapi';
import { calculateVehicleProfit, toMoney } from '../../../utils/profit';

export default {
  async overview(ctx: any) {
    const strapi = (global as any).strapi as Core.Strapi;
    const { from, to } = ctx.query as Record<string, string>;

    const [vehicles, expenses, sales, enquiries, testDrives, reservations, payments] =
      await Promise.all([
        strapi.documents('api::vehicle.vehicle').findMany({
          populate: { expenses: true, sale: true },
          limit: 1000,
        }),
        strapi.documents('api::vehicle-expense.vehicle-expense').findMany({
          populate: { vehicle: { fields: ['documentId', 'title', 'stockNumber'] } },
          limit: 1000,
        }),
        strapi.documents('api::sale.sale').findMany({
          populate: {
            vehicle: { fields: ['documentId', 'title', 'stockNumber', 'acquisitionDate'] },
            payments: true,
          },
          limit: 1000,
        }),
        strapi.documents('api::enquiry.enquiry').findMany({ limit: 1000 }),
        strapi.documents('api::test-drive.test-drive').findMany({ limit: 1000 }),
        strapi.documents('api::reservation.reservation').findMany({ limit: 1000 }),
        strapi.documents('api::payment.payment').findMany({ limit: 1000 }),
      ]);

    const filteredSales = sales.filter((s: any) => {
      if (s.status !== 'completed') return false;
      if (from && s.saleDate < from) return false;
      if (to && s.saleDate > to) return false;
      return true;
    });

    const filteredExpenses = expenses.filter((e: any) => {
      if (e.status === 'cancelled') return false;
      if (from && e.expenseDate < from) return false;
      if (to && e.expenseDate > to) return false;
      return true;
    });

    const statusCounts: Record<string, { count: number; retailValue: number }> = {
      draft: { count: 0, retailValue: 0 },
      in_prep: { count: 0, retailValue: 0 },
      available: { count: 0, retailValue: 0 },
      reserved: { count: 0, retailValue: 0 },
      sold: { count: 0, retailValue: 0 },
      delivered: { count: 0, retailValue: 0 },
      archived: { count: 0, retailValue: 0 },
    };

    let inventoryRetailValue = 0;
    let inventoryCostBasis = 0;

    const vehicleProfitability = vehicles.map((v: any) => {
      const st = v.status || 'in_prep';
      if (!statusCounts[st]) statusCounts[st] = { count: 0, retailValue: 0 };
      statusCounts[st].count += 1;
      statusCounts[st].retailValue = toMoney(statusCounts[st].retailValue + toMoney(v.price));

      const profit = calculateVehicleProfit({
        askingPrice: v.price,
        salePrice: v.sale?.status === 'completed' ? v.sale.salePrice : null,
        acquisitionCost: v.acquisitionCost ?? 0,
        expenses: v.expenses ?? [],
        acquisitionDate: v.acquisitionDate,
        saleDate: v.sale?.saleDate ?? null,
      });

      if (['available', 'reserved', 'in_prep'].includes(st)) {
        inventoryRetailValue = toMoney(inventoryRetailValue + toMoney(v.price));
        inventoryCostBasis = toMoney(inventoryCostBasis + profit.totalCostBasis);
      }

      return {
        documentId: v.documentId,
        stockNumber: v.stockNumber,
        title: v.title,
        status: v.status,
        askingPrice: toMoney(v.price),
        salePrice: v.sale?.status === 'completed' ? toMoney(v.sale.salePrice) : null,
        acquisitionCost: profit.acquisitionCost,
        totalExpenses: profit.totalExpenses,
        totalCostBasis: profit.totalCostBasis,
        grossProfit: profit.grossProfit,
        profitMarginPercent: profit.profitMarginPercent,
        daysInStock: profit.daysInStock,
        isRealized: v.sale?.status === 'completed',
      };
    });

    const totalRevenue = filteredSales.reduce(
      (acc: number, s: any) => acc + toMoney(s.salePrice) - toMoney(s.discountAmount),
      0
    );
    const totalCostOfGoodsSold = filteredSales.reduce(
      (acc: number, s: any) =>
        acc + toMoney(s.acquisitionCostSnapshot) + toMoney(s.totalExpensesSnapshot),
      0
    );
    const totalGrossProfit = filteredSales.reduce(
      (acc: number, s: any) => acc + toMoney(s.grossProfit),
      0
    );
    const averageProfitMarginPercent =
      totalRevenue > 0 ? Math.round((totalGrossProfit / totalRevenue) * 10000) / 100 : 0;

    const daysList = vehicleProfitability
      .map((v: any) => v.daysInStock)
      .filter((d: number | null): d is number => d !== null);
    const averageDaysInStock =
      daysList.length > 0
        ? Math.round(daysList.reduce((a: number, b: number) => a + b, 0) / daysList.length)
        : 0;

    const totalExpenses = filteredExpenses.reduce(
      (acc: number, e: any) => acc + toMoney(e.amount),
      0
    );

    // Monthly sales breakdown
    const monthlyMap = new Map<
      string,
      { month: string; salesCount: number; revenue: number; costBasis: number; grossProfit: number }
    >();
    for (const s of filteredSales) {
      const month = String(s.saleDate || '').slice(0, 7) || 'Unknown';
      const entry = monthlyMap.get(month) || {
        month,
        salesCount: 0,
        revenue: 0,
        costBasis: 0,
        grossProfit: 0,
      };
      entry.salesCount += 1;
      entry.revenue = toMoney(entry.revenue + toMoney(s.salePrice) - toMoney(s.discountAmount));
      entry.costBasis = toMoney(
        entry.costBasis + toMoney(s.acquisitionCostSnapshot) + toMoney(s.totalExpensesSnapshot)
      );
      entry.grossProfit = toMoney(entry.grossProfit + toMoney(s.grossProfit));
      monthlyMap.set(month, entry);
    }

    // Expenses by category
    const expenseCatMap = new Map<string, { category: string; count: number; totalAmount: number }>();
    for (const e of filteredExpenses) {
      const cat = e.category || 'other';
      const entry = expenseCatMap.get(cat) || { category: cat, count: 0, totalAmount: 0 };
      entry.count += 1;
      entry.totalAmount = toMoney(entry.totalAmount + toMoney(e.amount));
      expenseCatMap.set(cat, entry);
    }

    const activeReservationsCount = reservations.filter((r: any) => r.status === 'active').length;
    const newEnquiriesCount = enquiries.filter((e: any) => e.status === 'new').length;
    const pendingTestDrivesCount = testDrives.filter((t: any) => t.status === 'pending').length;

    const succeededPaymentsTotal = payments
      .filter((p: any) => p.status === 'succeeded')
      .reduce(
        (acc: number, p: any) =>
          p.paymentType === 'refund' ? acc - toMoney(p.amount) : acc + toMoney(p.amount),
        0
      );

    const paymentsByMethod: Record<string, number> = {
      cash: 0,
      stripe: 0,
      bank_transfer: 0,
      card_terminal: 0,
      finance_disbursement: 0,
    };
    for (const p of payments) {
      if (p.status === 'succeeded' && p.paymentType !== 'refund') {
        const method = String(p.paymentMethod || 'bank_transfer');
        paymentsByMethod[method] = toMoney((paymentsByMethod[method] || 0) + toMoney(p.amount));
      }
    }

    let totalSalesCollected = 0;
    let totalOutstandingReceivables = 0;
    for (const s of filteredSales) {
      const netDue = toMoney(s.netAmountDue);
      const paidOnSale = (s.payments || [])
        .filter((p: any) => p.status === 'succeeded')
        .reduce(
          (acc: number, p: any) =>
            p.paymentType === 'refund' ? acc - toMoney(p.amount) : acc + toMoney(p.amount),
          0
        );
      totalSalesCollected = toMoney(totalSalesCollected + paidOnSale);
      totalOutstandingReceivables = toMoney(
        totalOutstandingReceivables + Math.max(0, netDue - paidOnSale)
      );
    }

    const conversionRatePercent =
      enquiries.length > 0
        ? Math.round((filteredSales.length / enquiries.length) * 10000) / 100
        : 0;

    ctx.body = {
      data: {
        kpis: {
          totalVehicles: vehicles.length,
          availableVehicles: statusCounts.available.count,
          reservedVehicles: statusCounts.reserved.count,
          soldVehicles: statusCounts.sold.count,
          inPrepVehicles: statusCounts.in_prep.count,
          inventoryRetailValue: toMoney(inventoryRetailValue),
          inventoryCostBasis: toMoney(inventoryCostBasis),
          totalSalesCount: filteredSales.length,
          totalRevenue: toMoney(totalRevenue),
          totalCostOfGoodsSold: toMoney(totalCostOfGoodsSold),
          totalGrossProfit: toMoney(totalGrossProfit),
          averageProfitMarginPercent,
          averageDaysInStock,
          totalExpenses: toMoney(totalExpenses),
          succeededPaymentsTotal: toMoney(succeededPaymentsTotal),
          totalSalesCollected: toMoney(totalSalesCollected),
          totalOutstandingReceivables: toMoney(totalOutstandingReceivables),
          paymentsByMethod,
          newEnquiriesCount,
          totalEnquiriesCount: enquiries.length,
          pendingTestDrivesCount,
          totalTestDrivesCount: testDrives.length,
          activeReservationsCount,
          conversionRatePercent,
        },
        inventoryByStatus: Object.entries(statusCounts).map(([status, val]) => ({
          status,
          ...val,
        })),
        monthlySales: Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month)),
        expensesByCategory: Array.from(expenseCatMap.values()).sort(
          (a, b) => b.totalAmount - a.totalAmount
        ),
        vehicleProfitability,
      },
    };
  },

  async exportSalesCsv(ctx: any) {
    const strapi = (global as any).strapi as Core.Strapi;
    const sales = await strapi.documents('api::sale.sale').findMany({
      sort: { saleDate: 'desc' },
      populate: {
        vehicle: { fields: ['stockNumber', 'title', 'vin'] },
      },
      limit: 1000,
    });

    const escapeCsv = (val: unknown) => {
      let str = String(val ?? '');
      // Neutralize spreadsheet formula prefixes (=, +, -, @, tab, CR)
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'Sale Number',
      'Sale Date',
      'Stock Number',
      'Vehicle',
      'VIN',
      'Customer',
      'Sale Price',
      'Discount',
      'Acquisition Cost',
      'Vehicle Expenses',
      'Gross Profit',
      'Margin %',
      'Payment Status',
      'Status',
    ];

    const rows = sales.map((s: any) =>
      [
        s.saleNumber,
        s.saleDate,
        s.vehicle?.stockNumber,
        s.vehicle?.title,
        s.vehicle?.vin,
        s.customerName,
        toMoney(s.salePrice),
        toMoney(s.discountAmount),
        toMoney(s.acquisitionCostSnapshot),
        toMoney(s.totalExpensesSnapshot),
        toMoney(s.grossProfit),
        toMoney(s.profitMarginPercent),
        s.paymentStatus,
        s.status,
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    ctx.set('Content-Type', 'text/csv; charset=utf-8');
    ctx.set('Content-Disposition', 'attachment; filename="dealership-sales-profit-report.csv"');
    ctx.body = csv;
  },
};
