/**
 * Thermal bill paper: 2-inch (58 mm) or 3-inch (80 mm) rolls. The printer belongs to the counter, so the choice
 * is remembered on this device (browser), not on the account.
 */
export type PaperWidth = 58 | 80;

/** The width the printer can actually print on each roll (the head is narrower than the paper). */
export const PRINTABLE_MM: Record<PaperWidth, number> = { 58: 48, 80: 72 };

const KEY = 'billPaperWidth';

export function savedPaperWidth(): PaperWidth {
  try {
    return localStorage.getItem(KEY) === '80' ? 80 : 58;
  } catch {
    return 58;
  }
}

export function savePaperWidth(w: PaperWidth) {
  try {
    localStorage.setItem(KEY, String(w));
  } catch {
    // Private mode or storage blocked: the choice just isn't remembered.
  }
}
