import { factories } from '@strapi/strapi';
import { toMoney } from '../../../utils/profit';

export default factories.createCoreController('api::vehicle-expense.vehicle-expense', ({ strapi }) => ({
  async list(ctx) {
    const { vehicleDocumentId, category, status, from, to } = ctx.query as Record<string, string>;
    const filters: any = {};

    if (vehicleDocumentId) {
      filters.vehicle = { documentId: vehicleDocumentId };
    }
    if (category && category !== 'all') {
      filters.category = category;
    }
    if (status && status !== 'all') {
      filters.status = status;
    }
    if (from || to) {
      filters.expenseDate = {};
      if (from) filters.expenseDate.$gte = from;
      if (to) filters.expenseDate.$lte = to;
    }

    const expenses = await strapi.documents('api::vehicle-expense.vehicle-expense').findMany({
      filters,
      sort: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber', 'make', 'model', 'year'] },
        recordedBy: { fields: ['id', 'username', 'fullName', 'email'] },
      },
      limit: 500,
    });

    const totalAmount = expenses
      .filter((e: any) => e.status !== 'cancelled')
      .reduce((acc: number, e: any) => acc + toMoney(e.amount), 0);

    ctx.body = {
      data: expenses.map((e: any) => ({ ...e, amount: toMoney(e.amount) })),
      meta: { total: expenses.length, totalAmount: toMoney(totalAmount) },
    };
  },

  async createExpense(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    const vehicleRef = body.vehicleDocumentId || body.vehicle;

    if (!body.title || !body.category || body.amount === undefined || !body.expenseDate || !vehicleRef) {
      return ctx.badRequest('title, category, amount, expenseDate, and vehicle are required');
    }

    const vehicle = await strapi.documents('api::vehicle.vehicle').findOne({
      documentId: String(vehicleRef),
    });
    if (!vehicle) {
      return ctx.notFound('Referenced vehicle not found');
    }

    const created = await strapi.documents('api::vehicle-expense.vehicle-expense').create({
      data: {
        title: body.title,
        category: body.category,
        amount: toMoney(body.amount),
        expenseDate: body.expenseDate,
        vendorName: body.vendorName,
        invoiceNumber: body.invoiceNumber,
        status: body.status || 'approved',
        notes: body.notes,
        vehicle: vehicle.documentId,
        recordedBy: ctx.state.user?.id,
      },
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber'] },
        recordedBy: { fields: ['id', 'username', 'fullName'] },
      },
    });

    ctx.status = 201;
    ctx.body = { data: { ...created, amount: toMoney(created.amount) } };
  },

  async updateExpense(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    const existing = await strapi.documents('api::vehicle-expense.vehicle-expense').findOne({
      documentId: id,
    });
    if (!existing) {
      return ctx.notFound('Expense not found');
    }

    const updateData: any = { ...body };
    if (updateData.amount !== undefined) {
      updateData.amount = toMoney(updateData.amount);
    }
    if (updateData.vehicleDocumentId) {
      updateData.vehicle = updateData.vehicleDocumentId;
      delete updateData.vehicleDocumentId;
    }

    const updated = await strapi.documents('api::vehicle-expense.vehicle-expense').update({
      documentId: id,
      data: updateData,
      populate: {
        vehicle: { fields: ['documentId', 'title', 'stockNumber'] },
        recordedBy: { fields: ['id', 'username', 'fullName'] },
      },
    });

    if (!updated) {
      return ctx.notFound('Expense not found');
    }

    ctx.body = { data: { ...updated, amount: toMoney(updated.amount) } };
  },

  async deleteExpense(ctx) {
    const { id } = ctx.params;
    const existing = await strapi.documents('api::vehicle-expense.vehicle-expense').findOne({
      documentId: id,
    });
    if (!existing) {
      return ctx.notFound('Expense not found');
    }
    await strapi.documents('api::vehicle-expense.vehicle-expense').delete({ documentId: id });
    ctx.body = { data: { documentId: id, deleted: true } };
  },
}));
