export default {
  routes: [
    {
      method: 'POST',
      path: '/test-drives/book',
      handler: 'test-drive.bookPublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/test-drives',
      handler: 'test-drive.list',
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
      path: '/test-drives/:id',
      handler: 'test-drive.updateBooking',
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
      method: 'DELETE',
      path: '/test-drives/:id',
      handler: 'test-drive.deleteBooking',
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
