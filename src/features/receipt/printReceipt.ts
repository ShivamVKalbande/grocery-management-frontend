import type { PaperWidth } from './paperWidth';

const STYLE_ID = 'receipt-page-size';
const PX_TO_MM = 25.4 / 96;

/**
 * Prints the bill as one long strip of the roll's width. CSS has no "auto" page height, so the height is
 * measured from the bill itself; the margins are zero because the printer adds its own. Chrome then sends the
 * page as an image, which is why Marathi and Hindi names print fine on cheap printers with no Devanagari font.
 */
export function printReceipt(el: HTMLElement, paper: PaperWidth) {
  const heightMm = Math.ceil(el.getBoundingClientRect().height * PX_TO_MM) + 8; // a little paper to tear off
  document.getElementById(STYLE_ID)?.remove();
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `@page { size: ${paper}mm ${heightMm}mm; margin: 0; }
@media print { html, body { background: #fff !important; } }`;
  document.head.appendChild(style);
  const cleanUp = () => {
    style.remove();
    window.removeEventListener('afterprint', cleanUp);
  };
  window.addEventListener('afterprint', cleanUp);
  window.print();
  return heightMm;
}
