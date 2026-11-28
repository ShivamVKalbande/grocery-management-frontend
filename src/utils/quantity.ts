/** Units as people say them: "3 kg", "12 pieces", "500 ml". */
const UNIT: Record<string, [string, string]> = {
  KG: ['kg', 'kg'],
  GRAM: ['g', 'g'],
  LITER: ['litre', 'litres'],
  ML: ['ml', 'ml'],
  PIECE: ['piece', 'pieces'],
};

/** "12.000" → "12", "99.850" → "99.85", "0.500" → "0.5". Stock is stored with 3 decimals; nobody needs to read the zeros. */
export function trimQty(q: string | number | null | undefined): string {
  if (q === null || q === undefined || q === '') return '';
  const n = Number(q);
  if (!Number.isFinite(n)) return String(q);
  return String(q).includes('.') ? String(q).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : String(q);
}

/** "12.000", "PIECE" → "12 pieces"; "3.000", "KG" → "3 kg"; "1.000", "LITER" → "1 litre". */
export function formatQty(q: string | number | null | undefined, unit: string): string {
  const t = trimQty(q);
  if (t === '') return '';
  const [one, many] = UNIT[unit] ?? [unit.toLowerCase(), unit.toLowerCase()];
  return `${t} ${Number(t) === 1 ? one : many}`;
}
