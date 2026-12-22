import { factories } from '@strapi/strapi';
import { calculateSaleSummary, toMoney } from '../../../utils/profit';
import { escapeHtml, sendNotificationEmail } from '../../../utils/email';
import { upsertCustomerRecord } from '../../../utils/customer';
import { appendStatusHistory } from '../../../utils/history';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';

function generateCode(prefix: string) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

export default factories.createCoreController('api::sale.sale', ({ strapi }) => ({
  async list(ctx) {
    const { status, paymentStatus, from, to } = ctx.query as Record<string, string>;
    const filters: any = {};
    if (status && status !== 'all') filters.status = status;
    if (paymentStatus && paymentStatus !== 'all') filters.paymentStatus = paymentStatus;
    if (from || to) {
      filters.saleDate = {};
      if (from) filters.saleDate.$gte = from;
      if (to) filters.saleDate.$lte = to;
    }

    const sales = await strapi.documents('api::sale.sale').findMany({
      filters,
      sort: [{ saleDate: 'desc' }, { createdAt: 'desc' }],
      populate: {
        vehicle: {
          fields: ['documentId', 'title', 'stockNumber', 'vin', 'make', 'model', 'year'],
        },
        reservation: { fields: ['documentId', 'reservationCode', 'depositAmount'] },
        salesperson: { fields: ['id', 'username', 'fullName', 'email'] },
        payments: true,
      },
      limit: 500,
    });

    ctx.body = {
      data: sales.map((s: any) => {
        const netAmountDue = toMoney(s.netAmountDue);
        const totalPaid = toMoney(
          (s.payments || [])
            .filter((p: any) => p.status === 'succeeded')
            .reduce(
              (acc: number, p: any) =>
                p.paymentType === 'refund' ? acc - toMoney(p.amount) : acc + toMoney(p.amount),
              0
            )
        );
        const remainingBalance =
          s.status === 'cancelled' ? 0 : toMoney(Math.max(0, netAmountDue - totalPaid));
        return {
          ...s,
          salePrice: toMoney(s.salePrice),
          discountAmount: toMoney(s.discountAmount),
          tradeInAllowance: toMoney(s.tradeInAllowance),
          feesAndTaxes: toMoney(s.feesAndTaxes),
          depositApplied: toMoney(s.depositApplied),
          netAmountDue,
          totalPaid,
          remainingBalance,
          acquisitionCostSnapshot: toMoney(s.acquisitionCostSnapshot),
          totalExpensesSnapshot: toMoney(s.totalExpensesSnapshot),
          grossProfit: toMoney(s.grossProfit),
          profitMarginPercent: toMoney(s.profitMarginPercent),
        };
      }),
      meta: { total: sales.length },
    };
  },

  async findOneSale(ctx) {
    const { id } = ctx.params;
    const sale = await strapi.documents('api::sale.sale').findOne({
      documentId: id,
      populate: {
        vehicle: { populate: { expenses: true } },
        reservation: true,
        salesperson: { fields: ['id', 'username', 'fullName', 'email'] },
        payments: true,
      },
    });
    if (!sale) return ctx.notFound('Sale not found');
    const netAmountDue = toMoney(sale.netAmountDue);
    const totalPaid = toMoney(
      (sale.payments || [])
        .filter((p: any) => p.status === 'succeeded')
        .reduce(
          (acc: number, p: any) =>
            p.paymentType === 'refund' ? acc - toMoney(p.amount) : acc + toMoney(p.amount),
          0
        )
    );
    const remainingBalance =
      sale.status === 'cancelled' ? 0 : toMoney(Math.max(0, netAmountDue - totalPaid));
    ctx.body = { data: { ...sale, netAmountDue, totalPaid, remainingBalance } };
  },

  async completeSale(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    if (
      !body.vehicleDocumentId ||
      !body.customerName ||
      !body.customerEmail ||
      !body.customerPhone ||
      body.salePrice === undefined
    ) {
      return ctx.badRequest(
        'vehicleDocumentId, customerName, customerEmail, customerPhone, and salePrice are required'
      );
    }

    const saleResult = await strapi.db.transaction(async () => {
      const vehicle = await strapi.documents('api::vehicle.vehicle').findOne({
        documentId: String(body.vehicleDocumentId),
        populate: {
          expenses: true,
          reservations: true,
          sale: true,
        },
      });

      if (!vehicle) throw new Error('VEHICLE_NOT_FOUND');
      if (vehicle.status === 'sold' || (vehicle.sale && vehicle.sale.status === 'completed')) {
        throw new Error('VEHICLE_ALREADY_SOLD');
      }

      const activeReservation = (vehicle.reservations || []).find(
        (r: any) =>
          (body.reservationDocumentId && r.documentId === body.reservationDocumentId) ||
          r.status === 'active'
      );

      const depositApplied =
        body.depositApplied !== undefined
          ? toMoney(body.depositApplied)
          : activeReservation
            ? toMoney(activeReservation.depositAmount)
            : 0;

      const summary = calculateSaleSummary({
        salePrice: body.salePrice,
        discountAmount: body.discountAmount ?? 0,
        tradeInAllowance: body.tradeInAllowance ?? 0,
        feesAndTaxes: body.feesAndTaxes ?? 0,
        depositApplied,
        acquisitionCost: vehicle.acquisitionCost ?? 0,
        expenses: vehicle.expenses ?? [],
      });

      const initialPaymentAmount = toMoney(body.initialPaymentAmount ?? 0);
      const computedPaymentStatus =
        body.paymentStatus ||
        (initialPaymentAmount >= summary.netAmountDue
          ? 'paid'
          : initialPaymentAmount > 0
            ? 'partial'
            : 'pending');

      const saleNumber = generateCode('SALE');
      const saleDate = body.saleDate || new Date().toISOString().slice(0, 10);
      const customer = await upsertCustomerRecord(strapi, {
        fullName: String(body.customerName).trim(),
        email: String(body.customerEmail).trim().toLowerCase(),
        phone: String(body.customerPhone).trim(),
        address: body.customerAddress ? String(body.customerAddress).trim() : undefined,
        source: 'sale',
      });

      const createdSale = await strapi.documents('api::sale.sale').create({
        data: {
          saleNumber,
          customerName: String(body.customerName).trim(),
          customerEmail: String(body.customerEmail).trim().toLowerCase(),
          customerPhone: String(body.customerPhone).trim(),
          customerAddress: body.customerAddress ? String(body.customerAddress).trim() : undefined,
          salePrice: summary.salePrice,
          discountAmount: summary.discountAmount,
          tradeInAllowance: summary.tradeInAllowance,
          feesAndTaxes: summary.feesAndTaxes,
          depositApplied: summary.depositApplied,
          netAmountDue: summary.netAmountDue,
          saleDate,
          paymentStatus: computedPaymentStatus,
          status: 'completed',
          paymentMethod: body.paymentMethod || 'bank_transfer',
          notes: body.notes ? String(body.notes).trim() : undefined,
          acquisitionCostSnapshot: summary.acquisitionCostSnapshot,
          totalExpensesSnapshot: summary.totalExpensesSnapshot,
          grossProfit: summary.grossProfit,
          profitMarginPercent: summary.profitMarginPercent,
          vehicle: vehicle.documentId,
          customer: customer?.documentId ?? undefined,
          reservation: activeReservation?.documentId ?? undefined,
          salesperson: ctx.state.user?.id,
        },
        populate: {
          vehicle: { fields: ['documentId', 'title', 'stockNumber', 'vin'] },
          salesperson: { fields: ['id', 'username', 'fullName'] },
        },
      });

      const finalVehicleStatus = body.markDelivered ? 'delivered' : 'sold';
      await strapi.documents('api::vehicle.vehicle').update({
        documentId: vehicle.documentId,
        data: {
          status: finalVehicleStatus,
          statusHistory: appendStatusHistory(
            vehicle.statusHistory,
            vehicle.status,
            finalVehicleStatus,
            ctx.state.user?.email || 'staff',
            `Completed ${saleNumber}`
          ),
        },
      });
      triggerFrontendRevalidation(['/', '/vehicles', `/vehicles/${vehicle.slug}`]);

      if (activeReservation) {
        await strapi.documents('api::reservation.reservation').update({
          documentId: activeReservation.documentId,
          data: { status: 'converted_to_sale' },
        });
      }

      if (initialPaymentAmount > 0) {
        await strapi.documents('api::payment.payment').create({
          data: {
            paymentReference: generateCode('PAY'),
            paymentType:
              initialPaymentAmount >= summary.netAmountDue ? 'full_payment' : 'balance_payment',
            paymentMethod:
              body.paymentMethod === 'cash'
                ? 'cash'
                : body.paymentMethod === 'finance'
                  ? 'finance_disbursement'
                  : 'bank_transfer',
            amount: initialPaymentAmount,
            currency: 'AUD',
            status: 'succeeded',
            paidAt: new Date().toISOString(),
            customerName: createdSale.customerName,
            customerEmail: createdSale.customerEmail,
            vehicle: vehicle.documentId,
            sale: createdSale.documentId,
            recordedBy: ctx.state.user?.id,
          },
        });
      }

      return createdSale;
    }).catch((err: any) => {
      if (err?.message === 'VEHICLE_NOT_FOUND') {
        ctx.notFound('Vehicle not found');
        return null;
      }
      if (err?.message === 'VEHICLE_ALREADY_SOLD') {
        ctx.conflict('This vehicle already has a completed sale.');
        return null;
      }
      throw err;
    });

    if (!saleResult) return;

    if (saleResult.customerEmail) {
      sendNotificationEmail({
        to: saleResult.customerEmail,
        subject: `Sale Confirmation (${saleResult.saleNumber}) - Apex Motors`,
        html: `<p>Dear ${escapeHtml(saleResult.customerName)},</p><p>Congratulations on your purchase of the <strong>${escapeHtml(saleResult.vehicle?.title)}</strong>!</p><p>Sale Number: <strong>${escapeHtml(saleResult.saleNumber)}</strong></p>`,
      }).catch(() => undefined);
    }

    ctx.status = 201;
    ctx.body = {
      data: {
        ...saleResult,
        totalPaid: toMoney(ctx.request.body?.initialPaymentAmount ?? 0),
        remainingBalance: toMoney(
          Math.max(
            0,
            toMoney(saleResult.netAmountDue) -
              toMoney(ctx.request.body?.initialPaymentAmount ?? 0)
          )
        ),
      },
    };
  },

  async cancelSale(ctx) {
    const { id } = ctx.params;

    const cancelled = await strapi.db.transaction(async () => {
      const existing = await strapi.documents('api::sale.sale').findOne({
        documentId: id,
        populate: { vehicle: true, reservation: true },
      });
      if (!existing) throw new Error('SALE_NOT_FOUND');

      const updated = await strapi.documents('api::sale.sale').update({
        documentId: id,
        data: { status: 'cancelled', paymentStatus: 'cancelled' },
      });

      if (existing.vehicle) {
        await strapi.documents('api::vehicle.vehicle').update({
          documentId: existing.vehicle.documentId,
          data: {
            status: 'available',
            statusHistory: appendStatusHistory(
              existing.vehicle.statusHistory,
              existing.vehicle.status,
              'available',
              ctx.state.user?.email || 'owner',
              `Sale ${existing.saleNumber} cancelled`
            ),
          },
        });
        triggerFrontendRevalidation(['/', '/vehicles', `/vehicles/${existing.vehicle.slug}`]);
      }

      return updated;
    }).catch((err: any) => {
      if (err?.message === 'SALE_NOT_FOUND') {
        ctx.notFound('Sale not found');
        return null;
      }
      throw err;
    });

    if (!cancelled) return;
    ctx.body = { data: cancelled };
  },
}));
