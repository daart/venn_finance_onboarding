import { z } from 'zod'
import { HttpError, fetchJson, request } from '../../api/client'
import type { ProfileDetails } from '../validation/profile-details'

const errorMessageSchema = z.object({ message: z.string().trim().min(1) })
const invalidCorporationNumberSchema = errorMessageSchema.extend({ valid: z.literal(false) })

const corporationValidationSchema = z.discriminatedUnion('valid', [
  z.object({ valid: z.literal(true), corporationNumber: z.string() }),
  invalidCorporationNumberSchema,
])

export async function validateCorporationNumber(value: string, signal?: AbortSignal) {
  let body: unknown

  try {
    body = await fetchJson(`/corporation-number/${encodeURIComponent(value)}`, { signal })
  } catch (error) {
    // The assignment specifies the rejection body but leaves its HTTP status open.
    if (error instanceof HttpError && [400, 404, 422].includes(error.status)) {
      const invalid = invalidCorporationNumberSchema.safeParse(error.body)
      if (invalid.success) {
        return invalid.data
      }
    }

    throw error
  }

  const result = corporationValidationSchema.parse(body)
  if (result.valid && result.corporationNumber !== value) {
    throw new Error('Corporation verification returned a different number')
  }

  return result
}

export async function submitProfileDetails(values: ProfileDetails, signal?: AbortSignal): Promise<void> {
  const { firstName, lastName, corporationNumber, phone } = values
  const response = await request('/profile-details', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firstName, lastName, corporationNumber, phone }),
    signal,
  })

  if (response.status !== 200) {
    throw new Error('Unexpected profile submission response status')
  }
}

export function getProfileSubmissionError(error: unknown): string {
  if (error instanceof HttpError && error.status === 400) {
    const result = errorMessageSchema.safeParse(error.body)
    if (result.success) {
      return result.data.message
    }
  }

  return 'Could not submit your profile details. Please try again.'
}
