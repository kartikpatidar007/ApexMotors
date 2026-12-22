import { factories } from '@strapi/strapi';
import { toMoney } from '../../../utils/profit';
import { getStripeClient } from '../../../utils/stripe';
import { escapeHtml, sendNotificationEmail } from '../../../utils/email';
import { appendStatusHistory } from '../../../utils/history';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';

function generatePaymentRef() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PAY-${datePart}-${rand}`;
}

export default factories.createCoreController('api::payment.payment', ({ strapi }) => ({
  async list(ctx) {
    const { status, paymentType, paymentMethod } = ctx.query as Record<string, string>;
    const filters: any = {};
    if (status && status !== 'all') filters.status = status;
    if (paymentType && paymentType !== 'all') filters.paymentType = paymentType;
    if (paymentMethod && paymentMethod !== 'all') filters.paymentMethod = paymentMethod;

    const payments = await strapi.documents('api::payment.payment').findMany({
      filters,
      sort: { createdAt: 'desc' },
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber'] },
        reservation: { fields: ['documentId', 'reservationCode', 'status'] },
        sale: { fields: ['documentId', 'saleNumber', 'netAmountDue', 'paymentStatus'] },
        recordedBy: { fields: ['id', 'username', 'fullName'] },
      },
      limit: 500,
    });

    const totalSucceeded = payments
      .filter((p: any) => p.status === 'succeeded')
      .reduce(
        (acc: number, p: any) =>
          p.paymentType === 'refund' ? acc - toMoney(p.amount) : acc + toMoney(p.amount),
        0
      );

    const byMethod = {
      cash: 0,
      stripe: 0,
      bank_transfer: 0,
      card_terminal: 0,
      finance_disbursement: 0,
    } as Record<string, number>;

    let totalRefunded = 0;
    for (const p of payments) {
      const amt = toMoney(p.amount);
      if (p.status === 'refunded' || (p.status === 'succeeded' && p.paymentType === 'refund')) {
        totalRefunded = toMoney(totalRefunded + amt);
      } else if (p.status === 'succeeded') {
        const m = String(p.paymentMethod || 'bank_transfer');
        byMethod[m] = toMoney((byMethod[m] || 0) + amt);
      }
    }

    ctx.body = {
      data: payments.map((p: any) => ({ ...p, amount: toMoney(p.amount) })),
      meta: {
        total: payments.length,
        totalSucceeded: toMoney(totalSucceeded),
        totalRefunded: toMoney(totalRefunded),
        byMethod,
      },
    };
  },

  async recordPayment(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    if (!body.paymentType || !body.paymentMethod || body.amount === undefined) {
      return ctx.badRequest('paymentType, paymentMethod, and amount are required');
    }

    const amount = toMoney(body.amount);
    if (amount <= 0) {
      return ctx.badRequest('Payment amount must be greater than zero.');
    }

    const created = await strapi.db.transaction(async () => {
      if (body.saleDocumentId) {
        const targetSale = await strapi.documents('api::sale.sale').findOne({
          documentId: String(body.saleDocumentId),
          populate: { payments: true },
        });
        if (!targetSale) {
          throw new Error('SALE_NOT_FOUND');
        }
        if (targetSale.status === 'cancelled') {
          throw new Error('SALE_CANCELLED');
        }
        if (body.paymentType !== 'refund' && (body.status || 'succeeded') === 'succeeded') {
          const alreadyPaid = (targetSale.payments || [])
            .filter((p: any) => p.status === 'succeeded')
            .reduce(
              (acc: number, p: any) =>
                p.paymentType === 'refund' ? acc - toMoney(p.amount) : acc + toMoney(p.amount),
              0
            );
          const remaining = toMoney(Math.max(0, toMoney(targetSale.netAmountDue) - alreadyPaid));
          if (amount > remaining + 0.01) {
            throw new Error(`OVERPAYMENT:${remaining}`);
          }
        }
      }

      const payment = await strapi.documents('api::payment.payment').create({
        data: {
          paymentReference: body.paymentReference || generatePaymentRef(),
          paymentType: body.paymentType,
          paymentMethod: body.paymentMethod,
          amount,
          currency: body.currency || 'AUD',
          status: body.status || 'succeeded',
          paidAt: body.paidAt || new Date().toISOString(),
          customerName: body.customerName,
          customerEmail: body.customerEmail,
          notes: body.notes,
          vehicle: body.vehicleDocumentId || undefined,
          reservation: body.reservationDocumentId || undefined,
          sale: body.saleDocumentId || undefined,
          recordedBy: ctx.state.user?.id,
        },
        populate: {
          vehicle: { fields: ['documentId', 'title', 'stockNumber'] },
          sale: { fields: ['documentId', 'saleNumber', 'netAmountDue', 'paymentStatus'] },
        },
      });

      if (body.saleDocumentId && (body.status || 'succeeded') === 'succeeded') {
        const sale = await strapi.documents('api::sale.sale').findOne({
          documentId: String(body.saleDocumentId),
          populate: { payments: true },
        });
        if (sale) {
          const totalPaidOnSale = (sale.payments || [])
            .filter((p: any) => p.status === 'succeeded')
            .reduce(
              (acc: number, p: any) =>
                p.paymentType === 'refund' ? acc - toMoney(p.amount) : acc + toMoney(p.amount),
              0
            );
          const netDue = toMoney(sale.netAmountDue);
          const nextPaymentStatus =
            totalPaidOnSale >= netDue ? 'paid' : totalPaidOnSale > 0 ? 'partial' : 'pending';
          await strapi.documents('api::sale.sale').update({
            documentId: sale.documentId,
            data: { paymentStatus: nextPaymentStatus },
          });
        }
      }

      return payment;
    }).catch((err: any) => {
      if (err?.message === 'SALE_NOT_FOUND') {
        ctx.notFound('Linked sale not found');
        return null;
      }
      if (err?.message === 'SALE_CANCELLED') {
        ctx.badRequest('Cannot record payment against a cancelled sale.');
        return null;
      }
      if (typeof err?.message === 'string' && err.message.startsWith('OVERPAYMENT:')) {
        const rem = err.message.split(':')[1];
        ctx.badRequest(`Payment amount exceeds remaining sale balance ($${rem}).`);
        return null;
      }
      throw err;
    });

    if (!created) return;

    ctx.status = 201;
    ctx.body = { data: { ...created, amount: toMoney(created.amount) } };
  },

  async stripeWebhook(ctx) {
    const stripe = getStripeClient();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!stripe || !webhookSecret) {
      return ctx.badRequest('Stripe webhook is not configured');
    }

    const sig = ctx.request.headers['stripe-signature'];
    const rawBody = (ctx.request.body as any)?.[Symbol.for('unparsedBody')];

    if (!sig || !rawBody) {
      return ctx.badRequest('Missing stripe-signature or raw body');
    }

    let event: any;
    try {
      event = stripe.webhooks.constructEvent(rawBody, String(sig), webhookSecret);
    } catch (err: any) {
      strapi.log.error('Stripe webhook signature verification failed', err);
      return ctx.badRequest(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      if (session.payment_status !== 'paid') {
        ctx.body = { received: true };
        return;
      }

      const reservationDocId = session.metadata?.reservationDocumentId;
      const paymentDocId = session.metadata?.paymentDocumentId;
      const vehicleDocId = session.metadata?.vehicleDocumentId;

      if (reservationDocId) {
        const resv = await strapi.db.transaction(async () => {
          const existing = await strapi.documents('api::reservation.reservation').findOne({
            documentId: reservationDocId,
            populate: { vehicle: true },
          });
          if (!existing || existing.status === 'active') return existing;

          if (existing.vehicle && existing.vehicle.status !== 'available') {
            strapi.log.warn(
              `Stripe checkout completed for ${existing.reservationCode} but vehicle ${existing.vehicle.documentId} is ${existing.vehicle.status}`
            );
            return null;
          }

          const updated = await strapi.documents('api::reservation.reservation').update({
            documentId: reservationDocId,
            data: {
              status: 'active',
              stripePaymentIntentId: String(session.payment_intent || ''),
            },
            populate: { vehicle: true },
          });

          if (paymentDocId) {
            await strapi.documents('api::payment.payment').update({
              documentId: paymentDocId,
              data: {
                status: 'succeeded',
                paidAt: new Date().toISOString(),
                stripePaymentIntentId: String(session.payment_intent || ''),
              },
            });
          }

          if (vehicleDocId && existing.vehicle) {
            await strapi.documents('api::vehicle.vehicle').update({
              documentId: vehicleDocId,
              data: {
                status: 'reserved',
                statusHistory: appendStatusHistory(
                  existing.vehicle.statusHistory,
                  existing.vehicle.status,
                  'reserved',
                  'stripe_webhook',
                  `Stripe Checkout completed (${existing.reservationCode})`
                ),
              },
            });
            triggerFrontendRevalidation(['/', '/vehicles', `/vehicles/${existing.vehicle.slug}`]);
          }

          return updated;
        });

        if (resv?.customerEmail) {
          sendNotificationEmail({
            to: resv.customerEmail,
            subject: `Reservation Confirmed (${resv.reservationCode})`,
            html: `<p>Hi ${escapeHtml(resv.customerName)},</p><p>Your Stripe reservation deposit has been confirmed for <strong>${escapeHtml(resv.vehicle?.title)}</strong>.</p>`,
          }).catch(() => undefined);
        }
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const intent = event.data.object;
      const payment = await strapi.documents('api::payment.payment').findFirst({
        filters: { stripePaymentIntentId: intent.id },
      });
      if (payment) {
        await strapi.documents('api::payment.payment').update({
          documentId: payment.documentId,
          data: { status: 'failed' },
        });
      }
    }

    ctx.body = { received: true };
  },
}));
