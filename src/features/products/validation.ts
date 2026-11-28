import { z } from 'zod';

// Mirrors backend src/modules/products/validation.ts by hand.
const moneyString = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, 'Enter a valid amount (up to 2 decimals)');
const quantityString = z.string().regex(/^\d{1,9}(\.\d{1,3})?$/, 'Enter a valid quantity (up to 3 decimals)');

const otherName = z.string().trim().max(150, 'Keep it under 150 characters');
const keywords = z.string().max(500, 'Keep it under 500 characters');

// Optional: empty = no MRP (loose goods). When given, the selling price may not be above it (checked below).
const mrpString = z.string().trim().refine((v) => v === '' || (/^\d{1,8}(\.\d{1,2})?$/.test(v) && Number(v) > 0), 'Enter the MRP printed on the pack, or leave it empty');
const withinMrp = (v: { mrp?: string; sellingPrice?: string }) => !v.mrp || !v.sellingPrice || Number(v.sellingPrice) <= Number(v.mrp);
const WITHIN_MRP = { message: "Your price can't be more than the MRP", path: ['sellingPrice'] };

const purchaseString = z.string().trim().min(1, 'Enter what you pay for it').regex(/^\d{1,8}(\.\d{1,2})?$/, 'Enter a valid amount (up to 2 decimals)');

const createProductBase = z.object({
  productCode: z.string().trim().min(1, 'Required').max(50),
  name: z.string().trim().min(1, 'Required').max(150),
  nameHi: otherName,
  nameMr: otherName,
  keywords,
  categoryId: z.string().optional(), // select value; '' means no category
  unit: z.enum(['KG', 'GRAM', 'LITER', 'ML', 'PIECE']),
  mrp: mrpString,
  purchasePrice: purchaseString,
  sellingPrice: moneyString,
  minStockThreshold: quantityString,
  openingStock: quantityString,
});
export const createProductFormSchema = createProductBase.refine(withinMrp, WITHIN_MRP);
export type CreateProductFormValues = z.infer<typeof createProductFormSchema>;
/** Staff who may not see costs: no purchase price box (the owner fills it in later). */
export const createProductFormSchemaNoCost = createProductBase.extend({ purchasePrice: z.string().optional() }).refine(withinMrp, WITHIN_MRP);

// unit, productCode and openingStock are immutable after creation (see backend comment on updateProductSchema).
const editProductBase = z.object({
  name: z.string().trim().min(1, 'Required').max(150),
  nameHi: otherName,
  nameMr: otherName,
  keywords,
  categoryId: z.string().optional(),
  sizeLabel: z.string().trim().max(40, 'At most 40 letters').optional(),
  mrp: mrpString,
  purchasePrice: purchaseString,
  sellingPrice: moneyString,
  minStockThreshold: quantityString,
  status: z.enum(['ACTIVE', 'INACTIVE']),
  isAvailable: z.boolean(),
});
export const editProductFormSchema = editProductBase.refine(withinMrp, WITHIN_MRP);
export type EditProductFormValues = z.infer<typeof editProductFormSchema>;
export const editProductFormSchemaNoCost = editProductBase.extend({ purchasePrice: z.string().optional() }).refine(withinMrp, WITHIN_MRP);

export const discountFormSchema = z
  .object({
    discountType: z.enum(['PERCENT', 'FLAT']),
    value: moneyString,
  })
  .refine((v) => Number(v.value) > 0, { message: 'Must be greater than 0', path: ['value'] })
  .refine((v) => !(v.discountType === 'PERCENT' && Number(v.value) > 100), { message: 'Percent discount cannot exceed 100', path: ['value'] });
export type DiscountFormValues = z.infer<typeof discountFormSchema>;
