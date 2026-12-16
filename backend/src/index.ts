import type { Core } from '@strapi/strapi';
import { initBackendSentry } from './utils/sentry';
import { seedDealershipData, syncAuthenticatedPermissions } from './bootstrap/seed';

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {
    initBackendSentry();
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await syncAuthenticatedPermissions(strapi);
    await seedDealershipData(strapi);
  },
};
