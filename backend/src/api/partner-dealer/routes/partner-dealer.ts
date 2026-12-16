export default {
  routes: [
    {
      method: 'GET',
      path: '/partner-dealers',
      handler: 'partner-dealer.find',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'inventory_manager', 'sales_manager'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/partner-dealers',
      handler: 'partner-dealer.create',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner'] },
          },
        ],
      },
    },
  ],
};
