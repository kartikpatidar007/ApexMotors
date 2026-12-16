export default {
  routes: [
    {
      method: 'PUT',
      path: '/home-page',
      handler: 'home-page.upsertHomePage',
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
