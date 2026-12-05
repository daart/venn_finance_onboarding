import { API_BASE_URL } from '../../api/constants';
import type { ProfileDetailsData } from '../../onboarding/profile-details/schema';

export const CORPORATION_NUMBER_VALIDATION_ROUTE = `${API_BASE_URL}/corporation-number/:number`;
export const PROFILE_DETAILS_SUBMISSION_ROUTE = `${API_BASE_URL}/profile-details`;

export const VALID_PROFILE_DETAILS = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  phone: '+14165550123',
  corporationNumber: '826417395',
} as const satisfies ProfileDetailsData;

export const INVALID_CORPORATION_NUMBER = '000000000';

export const VALID_CORPORATION_RESPONSE = {
  valid: true,
  corporationNumber: VALID_PROFILE_DETAILS.corporationNumber,
} as const;

export const INVALID_CORPORATION_RESPONSE = {
  valid: false,
  message: 'Invalid corporation number',
} as const;

export const PROFILE_FIELDS = [
  { name: 'firstName', label: 'First Name', requiredError: 'First name is required' },
  { name: 'lastName', label: 'Last Name', requiredError: 'Last name is required' },
  { name: 'phone', label: 'Phone Number', requiredError: 'Phone number is required' },
  {
    name: 'corporationNumber',
    label: 'Corporation Number',
    requiredError: 'Corporation number is required',
  },
] as const;

export const NAME_FIELD_KEYS = ['firstName', 'lastName'] as const;
export const INVALID_CORPORATION_LENGTHS = ['12345678', '1234567890'];

const PHONE_FORMAT_ERROR = 'Invalid phone number format';
const PHONE_COUNTRY_ERROR = 'Invalid Canadian phone number';

export const INVALID_PHONE_CASES = [
  {
    description: 'a number without the country code',
    value: '4165550123',
    error: PHONE_FORMAT_ERROR,
  },
  { description: 'a number with hyphens', value: '+1416-555-0123', error: PHONE_FORMAT_ERROR },
  { description: 'a number with a space', value: '+1 4165550123', error: PHONE_FORMAT_ERROR },
  {
    description: 'a number with an extra digit',
    value: '+113062776103',
    error: PHONE_FORMAT_ERROR,
  },
  { description: 'a number missing a digit', value: '+1306277610', error: PHONE_FORMAT_ERROR },
  { description: 'a number outside +1', value: '+442079460000', error: PHONE_FORMAT_ERROR },
  { description: 'a valid US number', value: '+12025550123', error: PHONE_COUNTRY_ERROR },
  { description: 'an invalid Canadian number', value: '+14161230123', error: PHONE_COUNTRY_ERROR },
];

export const INVALID_CORPORATION_REPLIES = [
  {
    description: 'a successful response for another number',
    status: 200,
    body: { valid: true, corporationNumber: '591863427' },
  },
  {
    description: 'a successful response missing the number',
    status: 200,
    body: { valid: true },
  },
  {
    description: 'a rejection with a success status',
    status: 200,
    body: INVALID_CORPORATION_RESPONSE,
  },
  {
    description: 'a confirmation with a rejection status',
    status: 404,
    body: VALID_CORPORATION_RESPONSE,
  },
  {
    description: 'a rejection with a blank message',
    status: 404,
    body: { valid: false, message: '   ' },
  },
];

export const SUCCESSFUL_POST_BODIES = [
  { description: 'plain text', body: 'OK' },
  { description: 'an empty body', body: null },
];

export const SUBMISSION_FAILURE_CASES = [
  { offline: false, description: 'HTTP 400', message: 'The profile could not be accepted' },
  {
    offline: true,
    description: 'an offline attempt',
    message: 'Unable to submit profile details. Please try again.',
  },
];

export const MALFORMED_ERROR_BODIES = [
  { description: 'no body', body: null },
  { description: 'plain text', body: 'Bad request' },
  { description: 'a missing message', body: {} },
  { description: 'a blank message', body: { message: '   ' } },
  { description: 'a non-string message', body: { message: 400 } },
];
