import type { Core } from '@strapi/strapi';

export interface StaffRolePolicyConfig {
  roles?: string[];
}

export async function isAuthorizedStaff(
  strapi: Core.Strapi,
  userId: number | string | undefined,
  allowedRoles: string[] = []
): Promise<boolean> {
  if (!userId) {
    return false;
  }

  // Re-fetch authoritative user record so role/active status changes take effect immediately
  const user = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: userId },
    select: ['id', 'username', 'email', 'blocked', 'staffRole', 'isActiveStaff', 'fullName'],
  });

  if (!user || user.blocked || user.isActiveStaff === false) {
    return false;
  }

  if (allowedRoles.length === 0) {
    return true;
  }

  const userRole = user.staffRole || 'staff';
  if (userRole === 'owner') {
    return true;
  }

  return allowedRoles.includes(userRole);
}

const requireStaffRole: Core.PolicyHandler = async (policyContext, config: unknown, { strapi }) => {
  const cfg = (config || {}) as StaffRolePolicyConfig;
  const stateUser = policyContext.state?.user;

  if (!stateUser || !stateUser.id) {
    return false;
  }

  return isAuthorizedStaff(strapi, stateUser.id, cfg?.roles ?? []);
};

export default requireStaffRole;
