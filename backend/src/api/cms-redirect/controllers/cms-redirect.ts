import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::cms-redirect.cms-redirect', ({ strapi }) => ({
  async listPublic(ctx) {
    const redirects = await strapi.documents('api::cms-redirect.cms-redirect').findMany({
      filters: { isActive: true },
      limit: 500,
    });
    ctx.body = { data: redirects };
  },

  async listAdmin(ctx) {
    const redirects = await strapi.documents('api::cms-redirect.cms-redirect').findMany({
      sort: { createdAt: 'desc' },
      limit: 500,
    });
    ctx.body = { data: redirects };
  },

  async createRedirect(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    if (!body.sourcePath || !body.destinationPath) {
      return ctx.badRequest('sourcePath and destinationPath are required');
    }
    const created = await strapi.documents('api::cms-redirect.cms-redirect').create({
      data: {
        sourcePath: String(body.sourcePath).trim(),
        destinationPath: String(body.destinationPath).trim(),
        permanent: body.permanent !== false,
        isActive: body.isActive !== false,
      },
    });
    ctx.status = 201;
    ctx.body = { data: created };
  },

  async deleteRedirect(ctx) {
    const { id } = ctx.params;
    await strapi.documents('api::cms-redirect.cms-redirect').delete({ documentId: id });
    ctx.body = { data: { documentId: id, deleted: true } };
  },
}));
