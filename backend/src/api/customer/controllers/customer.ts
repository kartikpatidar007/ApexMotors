import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::customer.customer', ({ strapi }) => ({
  async list(ctx) {
    const { search } = ctx.query as Record<string, string>;
    const filters: any = {};
    if (search) {
      filters.$or = [
        { fullName: { $containsi: search } },
        { email: { $containsi: search } },
        { phone: { $containsi: search } },
      ];
    }

    const customers = await strapi.documents('api::customer.customer').findMany({
      filters,
      sort: { createdAt: 'desc' },
      populate: {
        enquiries: { fields: ['documentId', 'referenceCode', 'status'] },
        testDrives: { fields: ['documentId', 'bookingCode', 'status'] },
        reservations: { fields: ['documentId', 'reservationCode', 'status'] },
        sales: { fields: ['documentId', 'saleNumber', 'salePrice', 'status'] },
      },
      limit: 500,
    });

    ctx.body = { data: customers, meta: { total: customers.length } };
  },

  async createCustomer(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    if (!body.fullName || !body.email) {
      return ctx.badRequest('fullName and email are required');
    }

    const email = String(body.email).trim().toLowerCase();
    const existing = await strapi.documents('api::customer.customer').findFirst({
      filters: { email },
    });
    if (existing) {
      return ctx.conflict('A customer with this email already exists.');
    }

    const created = await strapi.documents('api::customer.customer').create({
      data: {
        fullName: String(body.fullName).trim(),
        email,
        phone: body.phone ? String(body.phone).trim() : undefined,
        address: body.address ? String(body.address).trim() : undefined,
        notes: body.notes ? String(body.notes).trim() : undefined,
        source: body.source || 'admin',
      },
    });

    ctx.status = 201;
    ctx.body = { data: created };
  },

  async updateCustomer(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    const existing = await strapi.documents('api::customer.customer').findOne({ documentId: id });
    if (!existing) return ctx.notFound('Customer not found');

    const updated = await strapi.documents('api::customer.customer').update({
      documentId: id,
      data: {
        fullName: body.fullName ?? existing.fullName,
        phone: body.phone ?? existing.phone,
        address: body.address ?? existing.address,
        notes: body.notes ?? existing.notes,
      },
    });
    ctx.body = { data: updated };
  },
}));
