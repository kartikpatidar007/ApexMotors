export default {
  routes: [
    {
      method: 'POST',
      path: '/enquiries/submit',
      handler: 'enquiry.submitPublic',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/enquiries',
      handler: 'enquiry.list',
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
      path: '/enquiries/:id',
      handler: 'enquiry.updateEnquiry',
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
      path: '/enquiries/:id',
      handler: 'enquiry.deleteEnquiry',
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
