import { factories } from '@strapi/strapi';
import { calculateVehicleProfit, sumVehicleExpenses, toMoney } from '../../../utils/profit';
import { sanitizeVehicleForPublic } from '../../../utils/sanitize';

const PUBLIC_STATUSES = ['available', 'reserved'] as const;

export default factories.createCoreService('api::vehicle.vehicle', ({ strapi }) => ({
  async findPublicVehicles(query: Record<string, any>) {
    const page = Math.max(1, Number(query.page || 1));
    const pageSize = Math.min(48, Math.max(1, Number(query.pageSize || 12)));

    const filters: any = {
      status: { $in: query.includeReserved === 'false' ? ['available'] : PUBLIC_STATUSES },
      ownershipType: 'company_owned',
    };

    if (query.make) {
      filters.make = { $eqi: String(query.make) };
    }
    if (query.model) {
      filters.model = { $containsi: String(query.model) };
    }
    if (query.bodyType) {
      filters.bodyType = String(query.bodyType);
    }
    if (query.fuelType) {
      filters.fuelType = String(query.fuelType);
    }
    if (query.transmission) {
      filters.transmission = String(query.transmission);
    }
    if (query.condition) {
      filters.condition = String(query.condition);
    }
    if (query.featured === 'true') {
      filters.isFeatured = true;
    }
    if (query.minPrice || query.maxPrice) {
      filters.price = {};
      if (query.minPrice) filters.price.$gte = Number(query.minPrice);
      if (query.maxPrice) filters.price.$lte = Number(query.maxPrice);
    }
    if (query.minYear || query.maxYear) {
      filters.year = {};
      if (query.minYear) filters.year.$gte = Number(query.minYear);
      if (query.maxYear) filters.year.$lte = Number(query.maxYear);
    }
    if (query.maxMileage) {
      filters.mileage = { $lte: Number(query.maxMileage) };
    }
    if (query.search) {
      const term = String(query.search).trim();
      filters.$or = [
        { title: { $containsi: term } },
        { make: { $containsi: term } },
        { model: { $containsi: term } },
        { stockNumber: { $containsi: term } },
        { trim: { $containsi: term } },
      ];
    }

    let orderBy: any = { isFeatured: 'desc', createdAt: 'desc' };
    switch (query.sort) {
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;
      case 'price_desc':
        orderBy = { price: 'desc' };
        break;
      case 'year_desc':
        orderBy = { year: 'desc' };
        break;
      case 'mileage_asc':
        orderBy = { mileage: 'asc' };
        break;
      case 'newest':
        orderBy = { createdAt: 'desc' };
        break;
      default:
        orderBy = [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
    }

    const [items, total, allPublicForFacets] = await Promise.all([
      strapi.documents('api::vehicle.vehicle').findMany({
        filters,
        sort: orderBy,
        limit: pageSize,
        start: (page - 1) * pageSize,
        populate: { media: true },
      }),
      strapi.documents('api::vehicle.vehicle').count({ filters }),
      strapi.documents('api::vehicle.vehicle').findMany({
        filters: { status: { $in: [...PUBLIC_STATUSES] }, ownershipType: 'company_owned' },
        fields: ['make', 'bodyType', 'fuelType', 'transmission', 'price', 'year'],
        limit: 500,
      }),
    ]);

    const makes = Array.from(new Set(allPublicForFacets.map((v: any) => v.make).filter(Boolean))).sort();
    const bodyTypes = Array.from(new Set(allPublicForFacets.map((v: any) => v.bodyType).filter(Boolean))).sort();
    const fuelTypes = Array.from(new Set(allPublicForFacets.map((v: any) => v.fuelType).filter(Boolean))).sort();
    const transmissions = Array.from(new Set(allPublicForFacets.map((v: any) => v.transmission).filter(Boolean))).sort();

    return {
      data: items.map(sanitizeVehicleForPublic),
      meta: {
        pagination: {
          page,
          pageSize,
          pageCount: Math.max(1, Math.ceil(total / pageSize)),
          total,
        },
        facets: {
          makes,
          bodyTypes,
          fuelTypes,
          transmissions,
        },
      },
    };
  },

  async findPublicVehicleBySlug(slugOrId: string) {
    const matches = await strapi.documents('api::vehicle.vehicle').findMany({
      filters: {
        $or: [{ slug: slugOrId }, { documentId: slugOrId }],
        status: { $in: ['available', 'reserved', 'sold'] },
      },
      populate: { media: true },
      limit: 1,
    });

    const vehicle = matches[0];
    if (!vehicle) return null;
    return sanitizeVehicleForPublic(vehicle);
  },

  async enrichAdminVehicle(vehicle: any) {
    const expenses = Array.isArray(vehicle.expenses) ? vehicle.expenses : [];
    const salePrice = vehicle.sale?.status === 'completed' ? vehicle.sale.salePrice : null;
    const profit = calculateVehicleProfit({
      askingPrice: vehicle.price,
      salePrice,
      acquisitionCost: vehicle.acquisitionCost ?? 0,
      expenses,
      acquisitionDate: vehicle.acquisitionDate,
      saleDate: vehicle.sale?.saleDate ?? null,
    });

    return {
      ...vehicle,
      price: toMoney(vehicle.price),
      originalPrice: vehicle.originalPrice ? toMoney(vehicle.originalPrice) : null,
      acquisitionCost: toMoney(vehicle.acquisitionCost),
      reconditioningBudget: toMoney(vehicle.reconditioningBudget),
      reservationDepositAmount: toMoney(vehicle.reservationDepositAmount ?? 500),
      totalExpenses: sumVehicleExpenses(expenses),
      profitSummary: profit,
    };
  },
}));
