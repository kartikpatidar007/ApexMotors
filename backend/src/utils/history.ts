export interface StatusHistoryEntry {
  [key: string]: string | null;
  fromStatus: string | null;
  toStatus: string;
  changedBy: string;
  changedAt: string;
  note: string | null;
}

export function appendStatusHistory(
  existing: unknown,
  fromStatus: string | null | undefined,
  toStatus: string,
  changedBy = 'system',
  note?: string | null
): StatusHistoryEntry[] {
  const list: StatusHistoryEntry[] = Array.isArray(existing) ? [...existing] : [];
  const normalizedFrom = fromStatus ?? null;
  if (normalizedFrom === toStatus && list.length > 0) {
    return list;
  }
  list.unshift({
    fromStatus: normalizedFrom,
    toStatus,
    changedBy,
    changedAt: new Date().toISOString(),
    note: note ?? null,
  });
  return list.slice(0, 50);
}
