export default {
  routes: [
    {
      method: 'GET',
      path: '/payments',
      handler: 'payment.list',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'accountant'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/payments',
      handler: 'payment.recordPayment',
      config: {
        policies: [
          {
            name: 'global::require-staff-role',
            config: { roles: ['owner', 'sales_manager', 'accountant'] },
          },
        ],
      },
    },
    {
      method: 'POST',
      path: '/payments/stripe-webhook',
      handler: 'payment.stripeWebhook',
      config: { auth: false },
    },
  ],
};
