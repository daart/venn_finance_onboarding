import { describe, expect, it } from 'vitest'
import { profileDetailsSchema } from './profile-details'

const profile = {
  firstName: 'Avery',
  lastName: 'Roy',
  phone: '+14165550105',
  corporationNumber: '001234567',
}

describe('profile details validation', () => {
  it('accepts 50 characters and checks the length before trimming', () => {
    const name = 'A'.repeat(50)

    expect(profileDetailsSchema.safeParse({ ...profile, firstName: name }).success).toBe(true)
    expect(profileDetailsSchema.safeParse({ ...profile, firstName: ` ${name}` }).success).toBe(
      false,
    )
  })

  it('trims surrounding whitespace and accepts punctuation and Unicode in names', () => {
    const parsed = profileDetailsSchema.parse({
      ...profile,
      firstName: '  Zoë ',
      lastName: ' D’Arcy-López  ',
    })

    expect(parsed.firstName).toBe('Zoë')
    expect(parsed.lastName).toBe('D’Arcy-López')
  })

  it('rejects a whitespace-only name', () => {
    expect(profileDetailsSchema.safeParse({ ...profile, lastName: '   ' }).success).toBe(false)
  })

  it('accepts a Canadian number and rejects a US number with the same country code', () => {
    expect(profileDetailsSchema.safeParse(profile).success).toBe(true)
    expect(profileDetailsSchema.safeParse({ ...profile, phone: '+12125550105' }).success).toBe(
      false,
    )
  })

  it.each(['14165550105', '+1 (416) 555-0105', '+14165550105\n', '+1416555010'])(
    'rejects a phone number outside the exact +1 format: %j',
    (phone) => {
      expect(profileDetailsSchema.safeParse({ ...profile, phone }).success).toBe(false)
    },
  )

  it('preserves leading zeros and allows nine characters for the corporation identifier', () => {
    const parsed = profileDetailsSchema.parse(profile)
    const identifier = '12/A?B#78'

    expect(parsed.corporationNumber).toBe(profile.corporationNumber)
    expect(profileDetailsSchema.parse({ ...profile, corporationNumber: identifier })).toMatchObject({
      corporationNumber: identifier,
    })
  })

  it.each(['01234567', '0123456789'])(
    'rejects a corporation identifier of the wrong length',
    (corporationNumber) => {
      expect(profileDetailsSchema.safeParse({ ...profile, corporationNumber }).success).toBe(false)
    },
  )
})
