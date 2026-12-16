import type { Core } from '@strapi/strapi';

export interface StaffRolePolicyConfig {
  roles?: string[];
}

const requireStaffRole: Core.PolicyHandler = async (policyContext, config: unknown, { strapi }) => {
  const cfg = (config || {}) as StaffRolePolicyConfig;
  const stateUser = policyContext.state?.user;

  if (!stateUser || !stateUser.id) {
    return false;
  }

  // Re-fetch authoritative user record so role/active status changes take effect immediately
  const user = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: stateUser.id },
    select: ['id', 'username', 'email', 'blocked', 'staffRole', 'isActiveStaff', 'fullName'],
  });

  if (!user || user.blocked || user.isActiveStaff === false) {
    return false;
  }

  const allowedRoles = cfg?.roles ?? [];
  if (allowedRoles.length === 0) {
    return true;
  }

  const userRole = user.staffRole || 'staff';
  if (userRole === 'owner') {
    return true;
  }

  return allowedRoles.includes(userRole);
};

export default requireStaffRole;
