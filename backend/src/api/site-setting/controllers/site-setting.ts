import { factories } from '@strapi/strapi';
import { triggerFrontendRevalidation } from '../../../utils/revalidate';

export default factories.createCoreController('api::site-setting.site-setting', ({ strapi }) => ({
  async getPublic(ctx) {
    const [siteSetting, homePage, articles, pages, redirects] = await Promise.all([
      strapi.documents('api::site-setting.site-setting').findFirst({}),
      strapi.documents('api::home-page.home-page').findFirst({}),
      strapi.documents('api::cms-article.cms-article').findMany({
        filters: { isPublished: true },
        sort: { publishedDate: 'desc' },
        limit: 20,
      }),
      strapi.documents('api::cms-page.cms-page').findMany({
        filters: { isPublished: true },
        sort: { title: 'asc' },
        limit: 50,
      }),
      strapi.documents('api::cms-redirect.cms-redirect').findMany({
        filters: { isActive: true },
        limit: 200,
      }),
    ]);

    ctx.body = {
      data: {
        siteSetting,
        homePage,
        articles,
        pages,
        redirects,
      },
    };
  },

  async upsertSetting(ctx) {
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;
    const existing = await strapi.documents('api::site-setting.site-setting').findFirst({});

    const saved = existing
      ? await strapi.documents('api::site-setting.site-setting').update({
          documentId: existing.documentId,
          data: body as any,
        })
      : await strapi.documents('api::site-setting.site-setting').create({
          data: { ...(body as any), dealershipName: String(body.dealershipName || 'Apex Motors') },
        });

    triggerFrontendRevalidation(['/', '/vehicles', '/contact', '/about', '/services', '/financing']);
    ctx.body = { data: saved };
  },
}));
