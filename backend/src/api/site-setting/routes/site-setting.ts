export default {
  routes: [
    {
      method: 'GET',
      path: '/cms/public',
      handler: 'site-setting.getPublic',
      config: { auth: false },
    },
    {
      method: 'PUT',
      path: '/site-setting',
      handler: 'site-setting.upsertSetting',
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
