export default {
  routes: [
    {
      method: 'GET',
      path: '/vehicle-expenses',
      handler: 'vehicle-expense.list',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'inventory_manager', 'accountant', 'sales_manager', 'staff'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/vehicle-expenses',
      handler: 'vehicle-expense.createExpense',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'inventory_manager', 'accountant'] },
          },
        ],
      },
    },
    {
      method: 'PUT',
      path: '/vehicle-expenses/:id',
      handler: 'vehicle-expense.updateExpense',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'inventory_manager', 'accountant'] },
          },
        ],
      },
    },
    {
      method: 'DELETE',
      path: '/vehicle-expenses/:id',
      handler: 'vehicle-expense.deleteExpense',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'inventory_manager', 'accountant'] },
          },
        ],
      },
    },
  ],
};
