export default {
  routes: [
    {
      method: 'GET',
      path: '/cms-pages/public',
      handler: 'cms-page.listPublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/cms-pages/public/:slug',
      handler: 'cms-page.findBySlugPublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/cms-pages/admin',
      handler: 'cms-page.listAdmin',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'staff'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/cms-pages/admin',
      handler: 'cms-page.createPage',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager'] },
          },
        ],
      },
    },
    {
      method: 'PUT',
      path: '/cms-pages/admin/:id',
      handler: 'cms-page.updatePage',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager'] },
          },
        ],
      },
    },
    {
      method: 'DELETE',
      path: '/cms-pages/admin/:id',
      handler: 'cms-page.deletePage',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager'] },
          },
        ],
      },
    },
  ],
};
