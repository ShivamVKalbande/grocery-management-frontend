import { z } from 'zod';

// Mirrors backend src/modules/shops/validation.ts by hand.
const phone = z
  .string()
  .trim()
  .refine((v) => v === '' || /^[0-9+\-\s]{6,20}$/.test(v), 'Use digits only (spaces, + and - are fine)');

export const shopDetailsSchema = z.object({
  name: z.string().trim().min(2, 'Enter the shop name').max(150),
  address: z.string().trim().max(255, 'Keep it under 255 characters'),
  phone,
});
export type ShopDetailsValues = z.infer<typeof shopDetailsSchema>;

export const createShopSchema = z.object({
  shopName: z.string().trim().min(2, 'Enter the shop name').max(150),
  shopCode: z
    .string()
    .trim()
    .min(3, 'At least 3 characters')
    .max(30)
    .regex(/^[A-Z0-9]+$/, 'Capital letters and digits only, e.g. SHIV001'),
  address: z.string().trim().max(255),
  phone,
  ownerName: z.string().trim().min(2, 'Enter the owner’s name').max(150),
  ownerMobile: z.string().trim().min(10, 'Enter a valid mobile number').max(15),
});
export type CreateShopValues = z.infer<typeof createShopSchema>;



/** Suggests a shop code from a name: "Shiv Grocery Store" → "SHIVGROCERY". The admin can change it. */
export function suggestShopCode(name: string): string {
  return name
    .toUpperCase()
    .replace(/\b(STORE|SHOP|THE|AND|&)\b/g, '')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}
