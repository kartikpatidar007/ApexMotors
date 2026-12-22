import type { Core } from '@strapi/strapi';
import { isAuthorizedStaff } from '../../policies/require-staff-role';

const UPLOAD_WRITE_ROLES = ['owner', 'inventory_manager', 'sales_manager'];
const UPLOAD_READ_ROLES = ['owner', 'inventory_manager', 'sales_manager', 'accountant', 'staff'];

function guardUploadAction(originalHandler: any, allowedRoles: string[]) {
  if (typeof originalHandler !== 'function') return originalHandler;
  return async (ctx: any, ...rest: any[]) => {
    const strapi = (global as any).strapi as Core.Strapi;
    const allowed = await isAuthorizedStaff(strapi, ctx.state?.user?.id, allowedRoles);
    if (!allowed) {
      return ctx.forbidden('Staff role authorization required for media operations.');
    }
    return originalHandler(ctx, ...rest);
  };
}

export default (plugin: any) => {
  const contentApi = plugin.controllers?.['content-api'];
  if (contentApi) {
    contentApi.upload = guardUploadAction(contentApi.upload, UPLOAD_WRITE_ROLES);
    contentApi.destroy = guardUploadAction(contentApi.destroy, UPLOAD_WRITE_ROLES);
    contentApi.find = guardUploadAction(contentApi.find, UPLOAD_READ_ROLES);
    contentApi.findPage = guardUploadAction(contentApi.findPage, UPLOAD_READ_ROLES);
    contentApi.findOne = guardUploadAction(contentApi.findOne, UPLOAD_READ_ROLES);
  }
  return plugin;
};
