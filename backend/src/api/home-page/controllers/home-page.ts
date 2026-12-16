import { factories } from '@strapi/strapi';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';

export default factories.createCoreController('api::home-page.home-page', ({ strapi }) => ({
  async upsertHomePage(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    const existing = await strapi.documents('api::home-page.home-page').findFirst({});

    const saved = existing
      ? await strapi.documents('api::home-page.home-page').update({
          documentId: existing.documentId,
          data: body,
        })
      : await strapi.documents('api::home-page.home-page').create({ data: body });

    triggerFrontendRevalidation(['/']);
    ctx.body = { data: saved };
  },
}));
