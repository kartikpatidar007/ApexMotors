export default {
  routes: [
    {
      method: 'POST',
      path: '/reservations/checkout',
      handler: 'reservation.initiateCheckout',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/reservations/confirm-demo',
      handler: 'reservation.confirmDemoPayment',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/reservations/status/:code',
      handler: 'reservation.publicStatus',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/reservations',
      handler: 'reservation.list',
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
      method: 'PUT',
      path: '/reservations/:id',
      handler: 'reservation.updateReservation',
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
