export default {
  routes: [
    {
      method: 'GET',
      path: '/cms-articles/public',
      handler: 'cms-article.listPublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/cms-articles/public/:slug',
      handler: 'cms-article.findOnePublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/cms-articles/admin',
      handler: 'cms-article.listAdmin',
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
      path: '/cms-articles/admin',
      handler: 'cms-article.createArticle',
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
      path: '/cms-articles/admin/:id',
      handler: 'cms-article.updateArticle',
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
      path: '/cms-articles/admin/:id',
      handler: 'cms-article.deleteArticle',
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
