export function formatMoney(value: string | number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid monetary value: ${String(value)}`);
  }
  return num.toFixed(2);
}
