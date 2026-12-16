import type { Core } from '@strapi/strapi';

export default {
  async listUsers(ctx: any) {
    const strapi = (global as any).strapi as Core.Strapi;
    const users = await strapi.db.query('plugin::users-permissions.user').findMany({
      select: [
        'id',
        'username',
        'email',
        'fullName',
        'phone',
        'department',
        'staffRole',
        'isActiveStaff',
        'blocked',
        'confirmed',
        'createdAt',
      ],
      orderBy: { createdAt: 'desc' },
    });

    ctx.body = { data: users };
  },

  async createUser(ctx: any) {
    const strapi = (global as any).strapi as Core.Strapi;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    if (!body.username || !body.email || !body.password) {
      return ctx.badRequest('username, email, and password are required');
    }

    const authRole = await strapi.db.query('plugin::users-permissions.role').findOne({
      where: { type: 'authenticated' },
    });

    const userService = strapi.plugin('users-permissions').service('user');
    const created = await userService.add({
      username: String(body.username).trim(),
      email: String(body.email).trim().toLowerCase(),
      password: String(body.password),
      fullName: body.fullName || body.username,
      phone: body.phone || '',
      department: body.department || 'Sales',
      staffRole: body.staffRole || 'staff',
      isActiveStaff: body.isActiveStaff !== false,
      confirmed: true,
      blocked: false,
      provider: 'local',
      role: authRole?.id,
    });

    const { password, resetPasswordToken, confirmationToken, ...safeUser } = created;
    ctx.status = 201;
    ctx.body = { data: safeUser };
  },

  async updateUser(ctx: any) {
    const strapi = (global as any).strapi as Core.Strapi;
    const { id } = ctx.params;
    const body = (ctx.request.body?.data || ctx.request.body || {}) as Record<string, any>;

    const existing = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: Number(id) },
    });
    if (!existing) {
      return ctx.notFound('Staff user not found');
    }

    const userService = strapi.plugin('users-permissions').service('user');
    const updatePayload: Record<string, any> = {};
    if (body.fullName !== undefined) updatePayload.fullName = body.fullName;
    if (body.phone !== undefined) updatePayload.phone = body.phone;
    if (body.department !== undefined) updatePayload.department = body.department;
    if (body.staffRole !== undefined) updatePayload.staffRole = body.staffRole;
    if (body.isActiveStaff !== undefined) updatePayload.isActiveStaff = Boolean(body.isActiveStaff);
    if (body.blocked !== undefined) updatePayload.blocked = Boolean(body.blocked);
    if (body.password) updatePayload.password = String(body.password);

    const updated = await userService.edit(existing.id, updatePayload);
    const { password, resetPasswordToken, confirmationToken, ...safeUser } = updated;
    ctx.body = { data: safeUser };
  },
};
