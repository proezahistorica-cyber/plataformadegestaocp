export function normalizeOrderNumber(value: string): string {
  const trimmed = value.trim();
  if (!/^\d{1,12}$/.test(trimmed)) {
    throw new Error("INVALID_ORDER_NUMBER");
  }
  return trimmed;
}