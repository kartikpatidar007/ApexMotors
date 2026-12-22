import crypto from 'crypto';
import { factories } from '@strapi/strapi';
import { escapeHtml, sendNotificationEmail } from '../../../utils/email';
import { upsertCustomerRecord } from '../../../utils/customer';
import { requireTurnstile } from '../../../utils/turnstile';

function generateBookingCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TD-${datePart}-${rand}`;
}

export default factories.createCoreController('api::test-drive.test-drive', ({ strapi }) => ({
  async bookPublic(ctx) {
    if (!(await requireTurnstile(ctx))) return;

    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    if (
      !body.customerName ||
      !body.customerEmail ||
      !body.customerPhone ||
      !body.preferredDate ||
      !body.preferredTimeSlot ||
      !body.vehicleDocumentId
    ) {
      return ctx.badRequest(
        'customerName, customerEmail, customerPhone, preferredDate, preferredTimeSlot, and vehicleDocumentId are required'
      );
    }

    const vehicle = await strapi.documents('api::vehicle.vehicle').findOne({
      documentId: String(body.vehicleDocumentId),
    });

    if (!vehicle) {
      return ctx.notFound('Vehicle not found');
    }
    if (!['available', 'reserved'].includes(String(vehicle.status))) {
      return ctx.badRequest('This vehicle is not currently available for test drives.');
    }

    const customer = await upsertCustomerRecord(strapi, {
      fullName: String(body.customerName).trim(),
      email: String(body.customerEmail).trim().toLowerCase(),
      phone: String(body.customerPhone).trim(),
      source: 'test_drive',
    });

    const bookingCode = generateBookingCode();
    const created = await strapi.documents('api::test-drive.test-drive').create({
      data: {
        bookingCode,
        customerName: String(body.customerName).trim(),
        customerEmail: String(body.customerEmail).trim().toLowerCase(),
        customerPhone: String(body.customerPhone).trim(),
        preferredDate: body.preferredDate,
        preferredTimeSlot: body.preferredTimeSlot,
        notes: body.notes ? String(body.notes).trim() : undefined,
        status: 'pending',
        vehicle: vehicle.documentId,
        customer: customer?.documentId ?? undefined,
      },
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber', 'slug'] },
      },
    });

    if (created.customerEmail) {
      sendNotificationEmail({
        to: created.customerEmail,
        subject: `Test Drive Request (${bookingCode}) - ${vehicle.title}`,
        html: `<p>Hi ${escapeHtml(created.customerName)},</p><p>We have received your test drive request for the <strong>${escapeHtml(vehicle.title)}</strong> (${escapeHtml(vehicle.stockNumber)}).</p><p><strong>Requested Slot:</strong> ${escapeHtml(created.preferredDate)} at ${escapeHtml(created.preferredTimeSlot)}</p><p><strong>Booking Code:</strong> ${escapeHtml(bookingCode)}</p><p>Our showroom team will confirm your appointment shortly. Please bring a valid driver's license.</p>`,
      }).catch((err) => strapi.log.warn('Test drive email failed', err));
    }

    ctx.status = 201;
    ctx.body = { data: created };
  },

  async list(ctx) {
    const { status, search } = ctx.query as Record<string, string>;
    const filters: any = {};
    if (status && status !== 'all') filters.status = status;
    if (search) {
      filters.$or = [
        { customerName: { $containsi: search } },
        { customerEmail: { $containsi: search } },
        { bookingCode: { $containsi: search } },
      ];
    }

    const bookings = await strapi.documents('api::test-drive.test-drive').findMany({
      filters,
      sort: [{ preferredDate: 'asc' }, { createdAt: 'desc' }],
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber', 'price', 'slug'] },
        assignedTo: { fields: ['id', 'username', 'fullName', 'email'] },
      },
      limit: 500,
    });

    ctx.body = { data: bookings, meta: { total: bookings.length } };
  },

  async updateBooking(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    const existing = await strapi.documents('api::test-drive.test-drive').findOne({ documentId: id });
    if (!existing) return ctx.notFound('Test drive booking not found');

    const updated = await strapi.documents('api::test-drive.test-drive').update({
      documentId: id,
      data: {
        status: body.status ?? existing.status,
        preferredDate: body.preferredDate ?? existing.preferredDate,
        preferredTimeSlot: body.preferredTimeSlot ?? existing.preferredTimeSlot,
        driverLicenseVerified:
          body.driverLicenseVerified !== undefined
            ? Boolean(body.driverLicenseVerified)
            : existing.driverLicenseVerified,
        internalNotes: body.internalNotes ?? existing.internalNotes,
        assignedTo: body.assignedToId !== undefined ? body.assignedToId : undefined,
      },
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber', 'price', 'slug'] },
        assignedTo: { fields: ['id', 'username', 'fullName', 'email'] },
      },
    });

    ctx.body = { data: updated };
  },

  async deleteBooking(ctx) {
    const { id } = ctx.params;
    const existing = await strapi.documents('api::test-drive.test-drive').findOne({ documentId: id });
    if (!existing) return ctx.notFound('Test drive booking not found');
    await strapi.documents('api::test-drive.test-drive').delete({ documentId: id });
    ctx.body = { data: { documentId: id, deleted: true } };
  },
}));
