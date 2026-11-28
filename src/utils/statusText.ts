/** "READY_FOR_PICKUP" → "Ready for pickup": server codes are shown in sentence case, never shouted. */
export const statusText = (status: string) => {
  const s = status.replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};
