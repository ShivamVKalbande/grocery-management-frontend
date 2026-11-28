import { z } from 'zod';

// Mirrors backend src/modules/auth/validation.ts — kept in sync by hand for now.
export const loginSchema = z.object({
  mobile: z.string().min(10, 'Enter a valid mobile number').max(15),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const customerRegisterSchema = z.object({
  shopCode: z.string().min(3, 'Enter the shop code').max(30),
  name: z.string().min(2, 'Enter your name').max(150),
  mobile: z.string().min(10, 'Enter a valid mobile number').max(15),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
export type CustomerRegisterFormValues = z.infer<typeof customerRegisterSchema>;
