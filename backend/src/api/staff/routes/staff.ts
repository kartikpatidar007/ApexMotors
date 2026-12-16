export default {
  routes: [
    {
      method: 'GET',
      path: '/staff/users',
      handler: 'staff.listUsers',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/staff/users',
      handler: 'staff.createUser',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner'] },
          },
        ],
      },
    },
    {
      method: 'PUT',
      path: '/staff/users/:id',
      handler: 'staff.updateUser',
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
