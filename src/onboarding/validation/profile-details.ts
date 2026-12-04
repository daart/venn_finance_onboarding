import { parsePhoneNumberFromString } from 'libphonenumber-js/max'
import { z } from 'zod'

function nameSchema(label: string) {
  return z
    .string()
    .max(50, `${label} must be 50 characters or fewer`)
    .trim()
    .min(1, `${label} is required`)
}

function isCanadianPhoneNumber(value: string) {
  if (value.length !== 12 || !/^\+1[0-9]{10}$/.test(value)) {
    return false
  }

  const phone = parsePhoneNumberFromString(value, { extract: false })
  return phone?.country === 'CA' && phone.isValid()
}

export const corporationNumberSchema = z
  .string()
  .min(1, 'Corporation number is required')
  .length(9, 'Corporation number must be exactly 9 characters')

export const profileDetailsSchema = z.object({
  firstName: nameSchema('First name'),
  lastName: nameSchema('Last name'),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .refine(isCanadianPhoneNumber, 'Enter a valid Canadian phone number starting with +1'),
  corporationNumber: corporationNumberSchema,
})

export type ProfileDetails = z.infer<typeof profileDetailsSchema>
