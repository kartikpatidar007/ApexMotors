export type StaffRole = 'owner' | 'sales_manager' | 'inventory_manager' | 'accountant' | 'staff';

export const STAFF_ROLES: StaffRole[] = [
  'owner',
  'sales_manager',
  'inventory_manager',
  'accountant',
  'staff',
];

export default (plugin: any) => {
  plugin.contentTypes.user.schema.attributes.staffRole = {
    type: 'enumeration',
    enum: STAFF_ROLES,
    default: 'staff',
  };
  plugin.contentTypes.user.schema.attributes.fullName = {
    type: 'string',
  };
  plugin.contentTypes.user.schema.attributes.phone = {
    type: 'string',
  };
  plugin.contentTypes.user.schema.attributes.department = {
    type: 'string',
  };
  plugin.contentTypes.user.schema.attributes.isActiveStaff = {
    type: 'boolean',
    default: true,
  };

  return plugin;
};
