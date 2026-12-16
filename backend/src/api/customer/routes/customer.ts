export default {
  routes: [
    {
      method: 'GET',
      path: '/customers',
      handler: 'customer.list',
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
      path: '/customers',
      handler: 'customer.createCustomer',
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
      method: 'PUT',
      path: '/customers/:id',
      handler: 'customer.updateCustomer',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'staff'] },
          },
        ],
      },
    },
  ],
};
