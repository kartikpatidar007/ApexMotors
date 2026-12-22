import crypto from 'crypto';
import { factories } from '@strapi/strapi';
import { toMoney } from '../../../utils/profit';
import { getStripeClient, isDemoCheckoutAllowed, isStripeConfigured } from '../../../utils/stripe';
import { escapeHtml, sendNotificationEmail } from '../../../utils/email';
import { upsertCustomerRecord } from '../../../utils/customer';
import { appendStatusHistory } from '../../../utils/history';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';
import { requireTurnstile } from '../../../utils/turnstile';

function generateCode(prefix: string) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

function resolveTrustedFrontendUrl(requestOrigin: unknown): string {
  const configured = process.env.FRONTEND_URL || 'http://localhost:3000';
  const extra = (process.env.CORS_ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = new Set([configured, ...extra]);

  if (typeof requestOrigin === 'string' && allowedOrigins.has(requestOrigin)) {
    return requestOrigin;
  }
  return configured;
}

export default factories.createCoreController('api::reservation.reservation', ({ strapi }) => ({
  async initiateCheckout(ctx) {
    if (!(await requireTurnstile(ctx))) return;

    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    if (!body.vehicleDocumentId || !body.customerName || !body.customerEmail || !body.customerPhone) {
      return ctx.badRequest('vehicleDocumentId, customerName, customerEmail, and customerPhone are required');
    }

    const frontendUrl = resolveTrustedFrontendUrl(ctx.request.headers.origin);

    const { reservation, payment, vehicle, depositAmount, currency } = await strapi.db.transaction(
      async () => {
        const vehicleDoc = await strapi.documents('api::vehicle.vehicle').findOne({
          documentId: String(body.vehicleDocumentId),
        });

        if (!vehicleDoc) {
          throw new Error('VEHICLE_NOT_FOUND');
        }
        if (vehicleDoc.status !== 'available') {
          throw new Error('VEHICLE_NOT_AVAILABLE');
        }

        const siteSetting = await strapi.documents('api::site-setting.site-setting').findFirst({});
        const amount = toMoney(
          vehicleDoc.reservationDepositAmount || siteSetting?.defaultDepositAmount || 500
        );
        const curr = String(siteSetting?.currency || process.env.STRIPE_CURRENCY || 'AUD').toUpperCase();
        const reservationCode = generateCode('RES');
        const paymentReference = generateCode('PAY');
        const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

        const customer = await upsertCustomerRecord(strapi, {
          fullName: String(body.customerName).trim(),
          email: String(body.customerEmail).trim().toLowerCase(),
          phone: String(body.customerPhone).trim(),
          source: 'reservation',
        });

        const createdReservation = await strapi.documents('api::reservation.reservation').create({
          data: {
            reservationCode,
            customerName: String(body.customerName).trim(),
            customerEmail: String(body.customerEmail).trim().toLowerCase(),
            customerPhone: String(body.customerPhone).trim(),
            depositAmount: amount,
            currency: curr,
            status: 'pending_payment',
            expiresAt,
            notes: body.notes ? String(body.notes).trim() : undefined,
            vehicle: vehicleDoc.documentId,
            customer: customer?.documentId ?? undefined,
          },
        });

        const createdPayment = await strapi.documents('api::payment.payment').create({
          data: {
            paymentReference,
            paymentType: 'reservation_deposit',
            paymentMethod: 'stripe',
            amount,
            currency: curr,
            status: 'pending',
            customerName: createdReservation.customerName,
            customerEmail: createdReservation.customerEmail,
            vehicle: vehicleDoc.documentId,
            reservation: createdReservation.documentId,
          },
        });

        return {
          reservation: createdReservation,
          payment: createdPayment,
          vehicle: vehicleDoc,
          depositAmount: amount,
          currency: curr,
        };
      }
    ).catch((err: any) => {
      if (err?.message === 'VEHICLE_NOT_FOUND') {
        ctx.notFound('Vehicle not found');
        return null as any;
      }
      if (err?.message === 'VEHICLE_NOT_AVAILABLE') {
        ctx.conflict('Vehicle is no longer available for reservation.');
        return null as any;
      }
      throw err;
    });

    if (!reservation) return;

    const stripe = getStripeClient();

    if (stripe && isStripeConfigured()) {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: reservation.customerEmail,
        line_items: [
          {
            price_data: {
              currency: currency.toLowerCase(),
              product_data: {
                name: `Vehicle Reservation Deposit: ${vehicle.title}`,
                description: `Stock #${vehicle.stockNumber} — 48-hour showroom hold (${reservation.reservationCode})`,
              },
              unit_amount: Math.round(depositAmount * 100),
            },
            quantity: 1,
          },
        ],
        metadata: {
          reservationDocumentId: reservation.documentId,
          reservationCode: reservation.reservationCode,
          paymentDocumentId: payment.documentId,
          vehicleDocumentId: vehicle.documentId,
        },
        success_url: `${frontendUrl}/reservations/status?code=${encodeURIComponent(
          reservation.reservationCode
        )}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${frontendUrl}/vehicles/${encodeURIComponent(vehicle.slug)}?reservation=cancelled`,
      });

      await Promise.all([
        strapi.documents('api::reservation.reservation').update({
          documentId: reservation.documentId,
          data: { stripeSessionId: session.id },
        }),
        strapi.documents('api::payment.payment').update({
          documentId: payment.documentId,
          data: { stripeSessionId: session.id },
        }),
      ]);

      ctx.status = 201;
      ctx.body = {
        data: {
          mode: 'stripe',
          checkoutUrl: session.url,
          reservationCode: reservation.reservationCode,
          depositAmount,
          currency,
        },
      };
      return;
    }

    if (!isDemoCheckoutAllowed()) {
      return ctx.badRequest('Stripe payment gateway is not configured.');
    }

    const demoSessionId = `demo_sess_${reservation.reservationCode}`;
    await Promise.all([
      strapi.documents('api::reservation.reservation').update({
        documentId: reservation.documentId,
        data: { stripeSessionId: demoSessionId },
      }),
      strapi.documents('api::payment.payment').update({
        documentId: payment.documentId,
        data: { stripeSessionId: demoSessionId },
      }),
    ]);

    ctx.status = 201;
    ctx.body = {
      data: {
        mode: 'demo_stripe',
        checkoutUrl: `${frontendUrl}/reservations/status?code=${encodeURIComponent(
          reservation.reservationCode
        )}&demo=1`,
        reservationCode: reservation.reservationCode,
        depositAmount,
        currency,
      },
    };
  },

  async confirmDemoPayment(ctx) {
    if (isStripeConfigured() || !isDemoCheckoutAllowed()) {
      return ctx.forbidden('Demo checkout confirmation is disabled when live Stripe is configured.');
    }

    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    const code = String(body.reservationCode || '').trim();
    if (!code) {
      return ctx.badRequest('reservationCode is required');
    }

    const result = await strapi.db.transaction(async () => {
      const resv = await strapi.documents('api::reservation.reservation').findFirst({
        filters: { reservationCode: code },
        populate: { vehicle: true, payments: true },
      });

      if (!resv) throw new Error('RESERVATION_NOT_FOUND');
      if (resv.status === 'active') return resv;
      if (!resv.vehicle || resv.vehicle.status !== 'available') {
        throw new Error('VEHICLE_NOT_AVAILABLE');
      }

      const nowIso = new Date().toISOString();
      const updatedReservation = await strapi.documents('api::reservation.reservation').update({
        documentId: resv.documentId,
        data: {
          status: 'active',
          stripePaymentIntentId: `demo_pi_${code}`,
        },
        populate: { vehicle: true },
      });

      for (const p of resv.payments || []) {
        await strapi.documents('api::payment.payment').update({
          documentId: p.documentId,
          data: {
            status: 'succeeded',
            paidAt: nowIso,
            stripePaymentIntentId: `demo_pi_${code}`,
          },
        });
      }

      await strapi.documents('api::vehicle.vehicle').update({
        documentId: resv.vehicle.documentId,
        data: {
          status: 'reserved',
          statusHistory: appendStatusHistory(
            resv.vehicle.statusHistory,
            resv.vehicle.status,
            'reserved',
            'customer_checkout',
            `Reserved under ${code}`
          ),
        },
      });
      triggerFrontendRevalidation(['/', '/vehicles', `/vehicles/${resv.vehicle.slug}`]);

      return updatedReservation;
    }).catch((err: any) => {
      if (err?.message === 'RESERVATION_NOT_FOUND') {
        ctx.notFound('Reservation not found');
        return null;
      }
      if (err?.message === 'VEHICLE_NOT_AVAILABLE') {
        ctx.conflict('Vehicle is no longer available to reserve');
        return null;
      }
      throw err;
    });

    if (!result) return;

    if (result.customerEmail) {
      sendNotificationEmail({
        to: result.customerEmail,
        subject: `Vehicle Reserved (${result.reservationCode}) - ${result.vehicle?.title}`,
        html: `<p>Hi ${escapeHtml(result.customerName)},</p><p>Your refundable deposit of <strong>${escapeHtml(result.currency)} ${escapeHtml(result.depositAmount)}</strong> has been received.</p><p><strong>${escapeHtml(result.vehicle?.title)}</strong> is now reserved for you until ${escapeHtml(result.expiresAt)}.</p>`,
      }).catch((err) => strapi.log.warn('Reservation email failed', err));
    }

    ctx.body = { data: result };
  },

  async publicStatus(ctx) {
    const { code } = ctx.params;
    const reservation = await strapi.documents('api::reservation.reservation').findFirst({
      filters: { reservationCode: code },
      populate: {
        vehicle: {
          fields: ['documentId', 'title', 'slug', 'stockNumber', 'price', 'primaryImageUrl', 'status'],
        },
      },
    });

    if (!reservation) {
      return ctx.notFound('Reservation not found');
    }

    ctx.body = {
      data: {
        reservationCode: reservation.reservationCode,
        status: reservation.status,
        depositAmount: toMoney(reservation.depositAmount),
        currency: reservation.currency,
        expiresAt: reservation.expiresAt,
        customerName: reservation.customerName,
        vehicle: reservation.vehicle,
      },
    };
  },

  async list(ctx) {
    const { status } = ctx.query as Record<string, string>;
    const filters: any = {};
    if (status && status !== 'all') filters.status = status;

    const reservations = await strapi.documents('api::reservation.reservation').findMany({
      filters,
      sort: { createdAt: 'desc' },
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber', 'price', 'status', 'slug'] },
        payments: true,
      },
      limit: 500,
    });

    ctx.body = { data: reservations, meta: { total: reservations.length } };
  },

  async updateReservation(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    const updated = await strapi.db.transaction(async () => {
      const existing = await strapi.documents('api::reservation.reservation').findOne({
        documentId: id,
        populate: { vehicle: true, payments: true },
      });
      if (!existing) throw new Error('NOT_FOUND');

      const nextStatus = body.status ?? existing.status;

      const resv = await strapi.documents('api::reservation.reservation').update({
        documentId: id,
        data: {
          status: nextStatus,
          notes: body.notes ?? existing.notes,
        },
        populate: { vehicle: true, payments: true },
      });

      if (nextStatus === 'active' && existing.vehicle && existing.vehicle.status === 'available') {
        await strapi.documents('api::vehicle.vehicle').update({
          documentId: existing.vehicle.documentId,
          data: {
            status: 'reserved',
            statusHistory: appendStatusHistory(
              existing.vehicle.statusHistory,
              existing.vehicle.status,
              'reserved',
              ctx.state.user?.email || 'staff',
              `Reservation ${existing.reservationCode} activated`
            ),
          },
        });
      }

      if (['cancelled', 'expired', 'refunded'].includes(nextStatus) && existing.vehicle) {
        if (existing.vehicle.status === 'reserved') {
          await strapi.documents('api::vehicle.vehicle').update({
            documentId: existing.vehicle.documentId,
            data: {
              status: 'available',
              statusHistory: appendStatusHistory(
                existing.vehicle.statusHistory,
                existing.vehicle.status,
                'available',
                ctx.state.user?.email || 'staff',
                `Reservation ${existing.reservationCode} ${nextStatus}`
              ),
            },
          });
        }
        if (nextStatus === 'refunded') {
          for (const p of existing.payments || []) {
            if (p.status === 'succeeded') {
              await strapi.documents('api::payment.payment').update({
                documentId: p.documentId,
                data: { status: 'refunded' },
              });
            }
          }
        }
      }

      return resv;
    }).catch((err: any) => {
      if (err?.message === 'NOT_FOUND') {
        ctx.notFound('Reservation not found');
        return null;
      }
      throw err;
    });

    if (!updated) return;
    ctx.body = { data: updated };
  },
}));
