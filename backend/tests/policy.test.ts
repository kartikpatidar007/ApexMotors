import { describe, expect, it } from 'vitest';
import requireStaffRole from '../src/policies/require-staff-role';

function createMockStrapi(userRecord: any) {
  return {
    db: {
      query: () => ({
        findOne: async () => userRecord,
      }),
    },
  } as any;
}

describe('RBAC Policy: require-staff-role', () => {
  it('denies unauthenticated requests', async () => {
    const allowed = await requireStaffRole(
      { state: {} } as any,
      { roles: ['sales_manager'] },
      { strapi: createMockStrapi(null) }
    );
    expect(allowed).toBe(false);
  });

  it('denies blocked or inactive staff members', async () => {
    const allowed = await requireStaffRole(
      { state: { user: { id: 2 } } } as any,
      { roles: ['sales_manager'] },
      {
        strapi: createMockStrapi({
          id: 2,
          blocked: false,
          isActiveStaff: false,
          staffRole: 'sales_manager',
        }),
      }
    );
    expect(allowed).toBe(false);
  });

  it('allows owner across any role-restricted route', async () => {
    const allowed = await requireStaffRole(
      { state: { user: { id: 1 } } } as any,
      { roles: ['accountant'] },
      {
        strapi: createMockStrapi({
          id: 1,
          blocked: false,
          isActiveStaff: true,
          staffRole: 'owner',
        }),
      }
    );
    expect(allowed).toBe(true);
  });

  it('enforces exact non-owner role restrictions', async () => {
    const allowedAccountant = await requireStaffRole(
      { state: { user: { id: 3 } } } as any,
      { roles: ['owner', 'sales_manager'] },
      {
        strapi: createMockStrapi({
          id: 3,
          blocked: false,
          isActiveStaff: true,
          staffRole: 'accountant',
        }),
      }
    );
    expect(allowedAccountant).toBe(false);

    const allowedSales = await requireStaffRole(
      { state: { user: { id: 4 } } } as any,
      { roles: ['owner', 'sales_manager'] },
      {
        strapi: createMockStrapi({
          id: 4,
          blocked: false,
          isActiveStaff: true,
          staffRole: 'sales_manager',
        }),
      }
    );
    expect(allowedSales).toBe(true);
  });
});
