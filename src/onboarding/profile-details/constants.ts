import type { CountryCode } from 'libphonenumber-js';

export const SUPPORTED_COUNTRIES: CountryCode[] = ['CA'];

export const FIELDS = {
  FIRST_NAME: {
    name: 'firstName',
    label: 'First Name',
  },
  LAST_NAME: {
    name: 'lastName',
    label: 'Last Name',
  },
  PHONE: {
    name: 'phone',
    label: 'Phone Number',
  },
  CORPORATION_NUMBER: {
    name: 'corporationNumber',
    label: 'Corporation Number',
  },
} as const;

export const FORM_HEADING: string = 'Onboarding Form';
export const SUBMIT_BTN_TEXT: string = 'Submit';
export const CORPORATION_VALIDATION_PENDING_TEXT = 'Validating corporation number…';
export const SUBMISSION_PENDING_TEXT = 'Submitting profile details…';
export const SUBMISSION_SUCCESS_TEXT = 'Profile details submitted successfully.';
