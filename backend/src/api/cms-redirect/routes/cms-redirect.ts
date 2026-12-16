export default {
  routes: [
    {
      method: 'GET',
      path: '/cms-redirects/public',
      handler: 'cms-redirect.listPublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/cms-redirects/admin',
      handler: 'cms-redirect.listAdmin',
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
      path: '/cms-redirects/admin',
      handler: 'cms-redirect.createRedirect',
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
      path: '/cms-redirects/admin/:id',
      handler: 'cms-redirect.deleteRedirect',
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
