/** The link a shop shares (and encodes in its QR code) so customers register with that shop and no other. */
export function registrationLink(shopCode: string, origin: string = window.location.origin): string {
  return `${origin.replace(/\/$/, '')}/shop/${encodeURIComponent(shopCode)}/register`;
}
