import crypto from 'crypto';
import { factories } from '@strapi/strapi';
import { escapeHtml, sendNotificationEmail } from '../../../utils/email';
import { upsertCustomerRecord } from '../../../utils/customer';
import { requireTurnstile } from '../../../utils/turnstile';

function generateCode(prefix: string) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

export default factories.createCoreController('api::enquiry.enquiry', ({ strapi }) => ({
  async submitPublic(ctx) {
    if (!(await requireTurnstile(ctx))) return;

    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    if (!body.customerName || !body.customerEmail || !body.customerPhone || !body.message) {
      return ctx.badRequest('customerName, customerEmail, customerPhone, and message are required');
    }

    let vehicleDoc: any = null;
    if (body.vehicleDocumentId) {
      vehicleDoc = await strapi.documents('api::vehicle.vehicle').findOne({
        documentId: String(body.vehicleDocumentId),
      });
    }

    const customer = await upsertCustomerRecord(strapi, {
      fullName: String(body.customerName).trim(),
      email: String(body.customerEmail).trim().toLowerCase(),
      phone: String(body.customerPhone).trim(),
      source: body.source || 'website',
    });

    const referenceCode = generateCode('ENQ');
    const created = await strapi.documents('api::enquiry.enquiry').create({
      data: {
        referenceCode,
        customerName: String(body.customerName).trim(),
        customerEmail: String(body.customerEmail).trim().toLowerCase(),
        customerPhone: String(body.customerPhone).trim(),
        preferredContact: body.preferredContact || 'phone',
        enquiryType: body.enquiryType || (vehicleDoc ? 'vehicle_enquiry' : 'general'),
        message: String(body.message).trim(),
        tradeInDetails: body.tradeInDetails || null,
        status: 'new',
        source: body.source || 'website',
        vehicle: vehicleDoc?.documentId ?? undefined,
        customer: customer?.documentId ?? undefined,
      },
      populate: { vehicle: { fields: ['documentId', 'title', 'stockNumber', 'slug'] } },
    });

    // Non-blocking email notifications
    const vehicleLabel = vehicleDoc ? `${vehicleDoc.title} (${vehicleDoc.stockNumber})` : 'General Dealership Enquiry';
    if (created.customerEmail) {
      sendNotificationEmail({
        to: created.customerEmail,
        subject: `Enquiry Received (${referenceCode}) - Apex Motors`,
        html: `<p>Hi ${escapeHtml(created.customerName)},</p><p>Thank you for contacting Apex Motors regarding <strong>${escapeHtml(vehicleLabel)}</strong>.</p><p>Your reference code is <strong>${escapeHtml(referenceCode)}</strong>. A specialist will reach out via ${escapeHtml(created.preferredContact)} shortly.</p>`,
      }).catch((err) => strapi.log.warn('Enquiry customer email failed', err));
    }

    if (process.env.STAFF_NOTIFICATION_EMAIL) {
      sendNotificationEmail({
        to: process.env.STAFF_NOTIFICATION_EMAIL,
        subject: `[New Enquiry ${referenceCode}] ${created.customerName} - ${vehicleLabel}`,
        html: `<p><strong>Customer:</strong> ${escapeHtml(created.customerName)} (${escapeHtml(created.customerEmail)}, ${escapeHtml(created.customerPhone)})</p><p><strong>Type:</strong> ${escapeHtml(created.enquiryType)}</p><p><strong>Vehicle:</strong> ${escapeHtml(vehicleLabel)}</p><p><strong>Message:</strong> ${escapeHtml(created.message)}</p>`,
      }).catch((err) => strapi.log.warn('Enquiry staff email failed', err));
    }

    ctx.status = 201;
    ctx.body = { data: created };
  },

  async list(ctx) {
    const { status, enquiryType, search } = ctx.query as Record<string, string>;
    const filters: any = {};
    if (status && status !== 'all') filters.status = status;
    if (enquiryType && enquiryType !== 'all') filters.enquiryType = enquiryType;
    if (search) {
      filters.$or = [
        { customerName: { $containsi: search } },
        { customerEmail: { $containsi: search } },
        { referenceCode: { $containsi: search } },
      ];
    }

    const enquiries = await strapi.documents('api::enquiry.enquiry').findMany({
      filters,
      sort: { createdAt: 'desc' },
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber', 'price', 'slug'] },
        assignedTo: { fields: ['id', 'username', 'fullName', 'email'] },
      },
      limit: 500,
    });

    ctx.body = { data: enquiries, meta: { total: enquiries.length } };
  },

  async updateEnquiry(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    const existing = await strapi.documents('api::enquiry.enquiry').findOne({ documentId: id });
    if (!existing) return ctx.notFound('Enquiry not found');

    const updated = await strapi.documents('api::enquiry.enquiry').update({
      documentId: id,
      data: {
        status: body.status ?? existing.status,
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

  async deleteEnquiry(ctx) {
    const { id } = ctx.params;
    const existing = await strapi.documents('api::enquiry.enquiry').findOne({ documentId: id });
    if (!existing) return ctx.notFound('Enquiry not found');
    await strapi.documents('api::enquiry.enquiry').delete({ documentId: id });
    ctx.body = { data: { documentId: id, deleted: true } };
  },
}));
