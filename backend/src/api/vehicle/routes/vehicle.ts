export default {
  routes: [
    {
      method: 'GET',
      path: '/vehicles/public',
      handler: 'vehicle.findPublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/vehicles/public/:slug',
      handler: 'vehicle.findOnePublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/vehicles/admin',
      handler: 'vehicle.findAdmin',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'inventory_manager', 'accountant', 'staff'] },
          },
        ],
      },
    },
    {
      method: 'GET',
      path: '/vehicles/admin/:id',
      handler: 'vehicle.findOneAdmin',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'inventory_manager', 'accountant', 'staff'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/vehicles/admin',
      handler: 'vehicle.createAdmin',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'inventory_manager'] },
          },
        ],
      },
    },
    {
      method: 'PUT',
      path: '/vehicles/admin/:id',
      handler: 'vehicle.updateAdmin',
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
      method: 'DELETE',
      path: '/vehicles/admin/:id',
      handler: 'vehicle.deleteAdmin',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'inventory_manager'] },
          },
        ],
      },
    },
  ],
};
