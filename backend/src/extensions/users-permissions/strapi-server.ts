import { requireTurnstile } from '../../utils/turnstile';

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
    default: false,
  };

  // Enforce Turnstile verification on local staff login
  const originalCallback = plugin.controllers?.auth?.callback;
  if (typeof originalCallback === 'function') {
    plugin.controllers.auth.callback = async (ctx: any, ...rest: any[]) => {
      if ((ctx.params?.provider || 'local') === 'local') {
        const ok = await requireTurnstile(ctx);
        if (!ok) return;
      }
      return originalCallback(ctx, ...rest);
    };
  }

  // Disable public self-registration by default so anonymous users cannot register as staff
  const originalRegister = plugin.controllers?.auth?.register;
  if (typeof originalRegister === 'function') {
    plugin.controllers.auth.register = async (ctx: any, ...rest: any[]) => {
      if (process.env.ALLOW_PUBLIC_REGISTRATION !== 'true') {
        return ctx.forbidden('Public registration is disabled. Contact a dealership owner.');
      }
      return originalRegister(ctx, ...rest);
    };
  }

  return plugin;
};
