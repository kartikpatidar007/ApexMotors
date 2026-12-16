import { factories } from '@strapi/strapi';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';

export default factories.createCoreController('api::cms-page.cms-page', ({ strapi }) => ({
  async listPublic(ctx) {
    const pages = await strapi.documents('api::cms-page.cms-page').findMany({
      filters: { isPublished: true },
      sort: { title: 'asc' },
      limit: 100,
    });
    ctx.body = { data: pages };
  },

  async findBySlugPublic(ctx) {
    const { slug } = ctx.params;
    const page = await strapi.documents('api::cms-page.cms-page').findFirst({
      filters: { slug, isPublished: true },
    });
    if (!page) return ctx.notFound('Page not found');
    ctx.body = { data: page };
  },

  async listAdmin(ctx) {
    const pages = await strapi.documents('api::cms-page.cms-page').findMany({
      sort: { createdAt: 'desc' },
      limit: 100,
    });
    ctx.body = { data: pages };
  },

  async createPage(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    if (!body.title) return ctx.badRequest('title is required');
    const slug =
      body.slug ||
      String(body.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const created = await strapi.documents('api::cms-page.cms-page').create({
      data: { ...(body as any), title: String(body.title), slug },
    });
    triggerFrontendRevalidation([`/p/${slug}`, '/']);
    ctx.status = 201;
    ctx.body = { data: created };
  },

  async updatePage(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    const updated = await strapi.documents('api::cms-page.cms-page').update({
      documentId: id,
      data: body as any,
    });
    if (updated?.slug) {
      triggerFrontendRevalidation([`/p/${updated.slug}`, '/']);
    }
    ctx.body = { data: updated };
  },

  async deletePage(ctx) {
    const { id } = ctx.params;
    await strapi.documents('api::cms-page.cms-page').delete({ documentId: id });
    triggerFrontendRevalidation(['/']);
    ctx.body = { data: { documentId: id, deleted: true } };
  },
}));
