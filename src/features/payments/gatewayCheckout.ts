import type { GatewayOrder } from './paymentsApi';

/**
 * The single seam where a real payment gateway's checkout UI plugs in.
 *
 * The backend's gateway is still a stub (see backend README, Phase 5), so there is no real
 * checkout to open yet — this returns { opened: false } and the caller tells the customer
 * plainly. When you connect Razorpay/Cashfree: load their checkout script, open it with
 * order.keyId / order.gatewayOrderId / order.amount here, and return { opened: true }.
 * Whatever the gateway's JS callback says, DO NOT treat it as "paid" — the order only
 * becomes PAID when the server-verified webhook arrives; poll the order's payment status.
 */
export async function openGatewayCheckout(_order: GatewayOrder): Promise<{ opened: boolean }> {
  return { opened: false };
}
