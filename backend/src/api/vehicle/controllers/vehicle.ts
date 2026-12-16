import { factories } from '@strapi/strapi';
import { appendStatusHistory } from '../../../utils/history';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';

export default factories.createCoreController('api::vehicle.vehicle', ({ strapi }) => ({
  async findPublic(ctx) {
    const result = await strapi.service('api::vehicle.vehicle').findPublicVehicles(ctx.query);
    ctx.body = result;
  },

  async findOnePublic(ctx) {
    const { slug } = ctx.params;
    const vehicle = await strapi.service('api::vehicle.vehicle').findPublicVehicleBySlug(slug);
    if (!vehicle) {
      return ctx.notFound('Vehicle not found');
    }
    ctx.body = { data: vehicle };
  },

  async findAdmin(ctx) {
    const { status, search, ownershipType, page = '1', pageSize = '50' } = ctx.query as Record<
      string,
      string
    >;
    const filters: any = {};
    if (status && status !== 'all') filters.status = status;
    if (ownershipType) filters.ownershipType = ownershipType;
    if (search) {
      filters.$or = [
        { title: { $containsi: search } },
        { stockNumber: { $containsi: search } },
        { vin: { $containsi: search } },
        { make: { $containsi: search } },
        { model: { $containsi: search } },
      ];
    }

    const pageNum = Math.max(1, Number(page));
    const limit = Math.min(100, Math.max(1, Number(pageSize)));

    const [vehicles, total] = await Promise.all([
      strapi.documents('api::vehicle.vehicle').findMany({
        filters,
        sort: { createdAt: 'desc' },
        limit,
        start: (pageNum - 1) * limit,
        populate: {
          expenses: true,
          sale: true,
          reservations: true,
          partnerDealer: true,
          media: true,
        },
      }),
      strapi.documents('api::vehicle.vehicle').count({ filters }),
    ]);

    const vehicleService = strapi.service('api::vehicle.vehicle');
    const enriched = await Promise.all(vehicles.map((v: any) => vehicleService.enrichAdminVehicle(v)));

    ctx.body = {
      data: enriched,
      meta: {
        pagination: {
          page: pageNum,
          pageSize: limit,
          pageCount: Math.max(1, Math.ceil(total / limit)),
          total,
        },
      },
    };
  },

  async findOneAdmin(ctx) {
    const { id } = ctx.params;
    const vehicle = await strapi.documents('api::vehicle.vehicle').findOne({
      documentId: id,
      populate: {
        expenses: true,
        enquiries: true,
        testDrives: true,
        reservations: true,
        payments: true,
        sale: true,
        partnerDealer: true,
        media: true,
      },
    });

    if (!vehicle) {
      return ctx.notFound('Vehicle not found');
    }

    const enriched = await strapi.service('api::vehicle.vehicle').enrichAdminVehicle(vehicle);
    ctx.body = { data: enriched };
  },

  async createAdmin(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    if (!body.title || !body.stockNumber || !body.vin || !body.make || !body.model || !body.year || !body.price) {
      return ctx.badRequest('Missing required vehicle fields (title, stockNumber, vin, make, model, year, price)');
    }

    // Phase 1 single-dealer enforcement while keeping schema Phase-2 ready
    const primaryPartner = await strapi.documents('api::partner-dealer.partner-dealer').findFirst({
      filters: { isPrimaryCompany: true },
    });

    const slugBase = `${body.year}-${body.make}-${body.model}-${body.stockNumber}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const initialStatus = body.status || 'in_prep';
    const actor = ctx.state.user?.email || ctx.state.user?.username || 'staff';
    const statusHistory = appendStatusHistory([], null, initialStatus, actor, 'Vehicle created');

    const created = await strapi.documents('api::vehicle.vehicle').create({
      data: {
        ...(body as any),
        slug: body.slug || slugBase,
        status: initialStatus,
        statusHistory,
        ownershipType: 'company_owned',
        partnerDealer: primaryPartner?.documentId ?? undefined,
      },
      populate: { expenses: true, sale: true, partnerDealer: true },
    });

    triggerFrontendRevalidation(['/', '/vehicles']);
    const enriched = await strapi.service('api::vehicle.vehicle').enrichAdminVehicle(created);
    ctx.status = 201;
    ctx.body = { data: enriched };
  },

  async updateAdmin(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    const existing = await strapi.documents('api::vehicle.vehicle').findOne({
      documentId: id,
      populate: { sale: true },
    });

    if (!existing) {
      return ctx.notFound('Vehicle not found');
    }

    const nextStatus = body.status || existing.status;
    const actor = ctx.state.user?.email || ctx.state.user?.username || 'staff';
    const statusHistory =
      nextStatus !== existing.status
        ? appendStatusHistory(
            existing.statusHistory,
            existing.status,
            nextStatus,
            actor,
            body.statusChangeNote
          )
        : existing.statusHistory;

    const updatePayload = { ...body };
    delete updatePayload.statusChangeNote;

    const updated = await strapi.documents('api::vehicle.vehicle').update({
      documentId: id,
      data: {
        ...updatePayload,
        statusHistory,
        ownershipType: body.ownershipType || existing.ownershipType || 'company_owned',
      },
      populate: { expenses: true, sale: true, partnerDealer: true },
    });

    triggerFrontendRevalidation(['/', '/vehicles', `/vehicles/${updated?.slug || existing.slug}`]);
    const enriched = await strapi.service('api::vehicle.vehicle').enrichAdminVehicle(updated);
    ctx.body = { data: enriched };
  },

  async deleteAdmin(ctx) {
    const { id } = ctx.params;
    const existing = await strapi.documents('api::vehicle.vehicle').findOne({
      documentId: id,
      populate: { sale: true, reservations: true },
    });

    if (!existing) {
      return ctx.notFound('Vehicle not found');
    }

    if (existing.sale && existing.sale.status === 'completed') {
      return ctx.conflict('Cannot delete a vehicle with a completed sale. Archive it instead.');
    }

    const hasActiveReservation = (existing.reservations || []).some(
      (r: any) => r.status === 'active'
    );
    if (hasActiveReservation) {
      return ctx.conflict('Cannot delete a vehicle with an active reservation.');
    }

    await strapi.documents('api::vehicle.vehicle').delete({ documentId: id });
    ctx.body = { data: { documentId: id, deleted: true } };
  },
}));
