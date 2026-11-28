import { z } from 'zod';

// Mirrors backend src/modules/team/validation.ts by hand.
export const addMemberSchema = z.object({
  name: z.string().trim().min(2, 'Enter their name').max(150),
  mobile: z.string().trim().min(10, 'Enter a valid mobile number').max(15),
  role: z.enum(['SHOP_MANAGER', 'SHOP_STAFF']),
});
export type AddMemberValues = z.infer<typeof addMemberSchema>;

export const editMemberSchema = z.object({
  role: z.enum(['SHOP_MANAGER', 'SHOP_STAFF']),
});
export type EditMemberValues = z.infer<typeof editMemberSchema>;
