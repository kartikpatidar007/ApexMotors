import { factories } from '@strapi/strapi';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';

export default factories.createCoreController('api::cms-article.cms-article', ({ strapi }) => ({
  async listPublic(ctx) {
    const articles = await strapi.documents('api::cms-article.cms-article').findMany({
      filters: { isPublished: true },
      sort: { publishedDate: 'desc' },
      limit: 50,
    });
    ctx.body = { data: articles };
  },

  async findOnePublic(ctx) {
    const { slug } = ctx.params;
    const article = await strapi.documents('api::cms-article.cms-article').findFirst({
      filters: { slug, isPublished: true },
    });
    if (!article) return ctx.notFound('Article not found');
    ctx.body = { data: article };
  },

  async listAdmin(ctx) {
    const articles = await strapi.documents('api::cms-article.cms-article').findMany({
      sort: { createdAt: 'desc' },
      limit: 100,
    });
    ctx.body = { data: articles };
  },

  async createArticle(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    if (!body.title) return ctx.badRequest('title is required');
    const slug =
      body.slug ||
      String(body.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const created = await strapi.documents('api::cms-article.cms-article').create({
      data: { ...(body as any), title: String(body.title), slug },
    });
    triggerFrontendRevalidation(['/', '/blog', `/blog/${slug}`]);
    ctx.status = 201;
    ctx.body = { data: created };
  },

  async updateArticle(ctx) {
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    const updated = await strapi.documents('api::cms-article.cms-article').update({
      documentId: id,
      data: body,
    });
    triggerFrontendRevalidation(['/', '/blog', ...(updated?.slug ? [`/blog/${updated.slug}`] : [])]);
    ctx.body = { data: updated };
  },

  async deleteArticle(ctx) {
    const { id } = ctx.params;
    await strapi.documents('api::cms-article.cms-article').delete({ documentId: id });
    triggerFrontendRevalidation(['/', '/blog']);
    ctx.body = { data: { documentId: id, deleted: true } };
  },
}));
