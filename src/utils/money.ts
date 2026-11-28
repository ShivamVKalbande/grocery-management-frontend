// Fixed-point money/quantity math for ESTIMATES shown in the UI. Mirrors the backend's
// utils/decimal.ts (BigInt, scale 2 for money, scale 3 for quantities) so the cart's
// estimate matches what the server computes at checkout. The server's figure is always
// the one that counts — nothing here is ever sent as a price.
export function toUnits(value: string, scale: number): bigint {
  const s = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error(`Invalid decimal: ${value}`);
  const negative = s.startsWith('-');
  const [intPart, frac = ''] = s.replace('-', '').split('.');
  if (frac.length > scale) throw new Error(`Too many decimal places: ${value}`);
  const units = BigInt(intPart + frac.padEnd(scale, '0'));
  return negative ? -units : units;
}

export function fromUnits(units: bigint, scale: number): string {
  const negative = units < 0n;
  const digits = (negative ? -units : units).toString().padStart(scale + 1, '0');
  const intPart = digits.slice(0, digits.length - scale);
  const frac = digits.slice(digits.length - scale);
  return `${negative ? '-' : ''}${intPart}${scale > 0 ? '.' + frac : ''}`;
}

export const addMoney = (a: string, b: string) => fromUnits(toUnits(a, 2) + toUnits(b, 2), 2);
export const subtractMoney = (a: string, b: string) => fromUnits(toUnits(a, 2) - toUnits(b, 2), 2);

/** money (2dp) x quantity (3dp), rounded half-up to 2dp — same rule as the backend. */
export function multiplyMoneyByQuantity(money: string, quantity: string): string {
  const product = toUnits(money, 2) * toUnits(quantity, 3);
  const rounded = product >= 0n ? (product + 500n) / 1000n : -((-product + 500n) / 1000n);
  return fromUnits(rounded, 2);
}

/** total / count, rounded half-up to 2dp — e.g. average order value. */
export function averageMoney(total: string, count: number): string {
  if (count <= 0) return '0.00';
  const n = BigInt(count);
  return fromUnits((toUnits(total, 2) * 2n + n) / (2n * n), 2);
}

/** part / whole as a percentage with one decimal ("25.0"), half-up; null when whole is zero or negative. Mirrors the backend. */
export function percentOf(part: string, whole: string): string | null {
  const w = toUnits(whole, 2);
  if (w <= 0n) return null;
  const p = toUnits(part, 2);
  const negative = p < 0n;
  const tenths = ((negative ? -p : p) * 1000n + w / 2n) / w;
  return fromUnits(negative ? -tenths : tenths, 1);
}

export const isMoney = (s: string) => /^\d{1,8}(\.\d{1,2})?$/.test(s.trim());

export function isValidQuantity(q: string): boolean {
  return /^\d{1,9}(\.\d{1,3})?$/.test(q) && toUnits(q, 3) > 0n;
}

/** Add/subtract a step to a quantity string, clamped so it stays positive. Returns null if it would hit zero. */
export function stepQuantity(q: string, step: string, direction: 1 | -1): string | null {
  const next = toUnits(q, 3) + BigInt(direction) * toUnits(step, 3);
  if (next <= 0n) return null;
  return fromUnits(next, 3).replace(/\.?0+$/, '') || '0';
}

/** ₹2239.5 → "₹2,239.50"; a loss → "−₹2,239.00" (minus before the rupee sign, Indian grouping). Display only. */
export function inrSigned(v: string | number): string {
  const n = Number(v);
  const s = `₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return n < 0 ? `−${s}` : s;
}
