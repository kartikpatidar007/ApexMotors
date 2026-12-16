export default {
  routes: [
    {
      method: 'GET',
      path: '/sales',
      handler: 'sale.list',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'accountant', 'staff'] },
          },
        ],
      },
    },
    {
      method: 'GET',
      path: '/sales/:id',
      handler: 'sale.findOneSale',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'accountant', 'staff'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/sales/complete',
      handler: 'sale.completeSale',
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
      path: '/sales/:id/cancel',
      handler: 'sale.cancelSale',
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
