import { toMoney } from './profit';

export function sanitizeVehicleForPublic(vehicle: any) {
  if (!vehicle) return null;
  const {
    acquisitionCost,
    acquisitionDate,
    acquisitionSource,
    acquisitionNotes,
    reconditioningBudget,
    expenses,
    enquiries,
    testDrives,
    sale,
    ...publicFields
  } = vehicle;

  return {
    ...publicFields,
    price: toMoney(vehicle.price),
    originalPrice: vehicle.originalPrice ? toMoney(vehicle.originalPrice) : null,
    reservationDepositAmount: toMoney(vehicle.reservationDepositAmount ?? 500),
    isAvailableForReservation: vehicle.status === 'available',
  };
}
