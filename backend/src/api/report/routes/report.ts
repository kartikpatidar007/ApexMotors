export default {
  routes: [
    {
      method: 'GET',
      path: '/reports/overview',
      handler: 'report.overview',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: {
              roles: ['owner', 'sales_manager', 'accountant', 'inventory_manager', 'staff'],
            },
          },
        ],
      },
    },
    {
      method: 'GET',
      path: '/reports/export-sales-csv',
      handler: 'report.exportSalesCsv',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'accountant'] },
          },
        ],
      },
    },
  ],
};
