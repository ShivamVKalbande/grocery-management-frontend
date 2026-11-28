export interface ImportRow {
  line: number;
  productCode: string;
  name: string;
  action: 'CREATE' | 'UPDATE' | 'UNCHANGED' | 'ERROR';
  changes: string[];
  errors: string[];
  warnings: string[];
}

export interface ImportResult {
  applied: boolean;
  ok: boolean;
  headerErrors: string[];
  summary: { rows: number; create: number; update: number; unchanged: number; errors: number; newCategories: string[] };
  rows: ImportRow[];
}

/** Saves a downloaded file in the browser. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A file saved by Excel as plain "CSV" (not "CSV UTF-8") turns Hindi/Marathi into ? or �. Spot that before importing. */
export function looksMangled(text: string): boolean {
  return text.includes('�') || /\?{3,}/.test(text);
}
