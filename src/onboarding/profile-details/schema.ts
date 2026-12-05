import { z } from 'zod';

import { isSupportedPhoneNumber } from '@/validators/phone';

import { SUPPORTED_COUNTRIES } from './constants';

const nameSchema = (requiredMessage: string) =>
  z.string().max(50, 'Maximum 50 characters').trim().min(1, requiredMessage);

export const profileDetailsSchema = z.object({
  firstName: nameSchema('First name is required'),
  lastName: nameSchema('Last name is required'),

  phone: z
    .string()
    .min(1, 'Phone number is required')
    .regex(/^\+1[0-9]{10}$/, 'Invalid phone number format')
    .refine(
      (value) => isSupportedPhoneNumber(value, SUPPORTED_COUNTRIES),
      'Invalid Canadian phone number',
    ),

  corporationNumber: z
    .string()
    .min(1, 'Corporation number is required')
    .length(9, 'Corporation number must contain 9 characters'),
});

export type ProfileDetailsData = z.infer<typeof profileDetailsSchema>;
