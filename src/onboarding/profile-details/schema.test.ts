// @vitest-environment node

import { describe, expect, it } from 'vitest';

import {
  INVALID_CORPORATION_LENGTHS,
  INVALID_PHONE_CASES,
  NAME_FIELD_KEYS,
  PROFILE_FIELDS,
  VALID_PROFILE_DETAILS,
} from '../../test/fixtures/profile-details';
import { profileDetailsSchema } from './schema';

describe('profileDetailsSchema', () => {
  it.each(PROFILE_FIELDS)('requires $label', ({ name, requiredError }) => {
    const result = profileDetailsSchema.safeParse({ ...VALID_PROFILE_DETAILS, [name]: '' });

    expect(result.error?.issues[0]).toMatchObject({ path: [name], message: requiredError });
  });

  it.each(NAME_FIELD_KEYS)('enforces the entered length of %s before trimming', (key) => {
    const field = profileDetailsSchema.shape[key];
    const atLimit = 'A'.repeat(50);

    expect(field.parse(atLimit)).toBe(atLimit);
    expect(field.safeParse(atLimit + 'A').error?.issues[0]?.message).toBe('Maximum 50 characters');
    expect(field.safeParse(atLimit + ' ').error?.issues[0]?.message).toBe('Maximum 50 characters');
  });

  it('trims both names and preserves Unicode and punctuation', () => {
    const result = profileDetailsSchema.parse({
      ...VALID_PROFILE_DETAILS,
      firstName: '  Élodie  ',
      lastName: '  O’Neill-Smith  ',
    });

    expect(result).toEqual({
      ...VALID_PROFILE_DETAILS,
      firstName: 'Élodie',
      lastName: 'O’Neill-Smith',
    });
  });

  it('rejects whitespace-only names', () => {
    const result = profileDetailsSchema.safeParse({
      ...VALID_PROFILE_DETAILS,
      firstName: '   ',
      lastName: '   ',
    });

    expect(result.error?.issues.map(({ message }) => message)).toEqual([
      'First name is required',
      'Last name is required',
    ]);
  });

  it('accepts and preserves the Canadian phone number from the assignment', () => {
    expect(profileDetailsSchema.shape.phone.parse('+13062776103')).toBe('+13062776103');
  });

  it.each(INVALID_PHONE_CASES)('rejects $description', ({ value, error }) => {
    const result = profileDetailsSchema.shape.phone.safeParse(value);

    expect(result.error?.issues[0]?.message).toBe(error);
  });

  it.each(INVALID_CORPORATION_LENGTHS)(
    'rejects a corporation number of the wrong length (%s)',
    (value) => {
      const result = profileDetailsSchema.shape.corporationNumber.safeParse(value);

      expect(result.error?.issues[0]?.message).toBe('Corporation number must contain 9 characters');
    },
  );

  it('keeps the nine-character corporation identifier as entered', () => {
    expect(profileDetailsSchema.shape.corporationNumber.parse('012345678')).toBe('012345678');
  });
});
