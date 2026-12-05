import type { CountryCode } from 'libphonenumber-js';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

export const isSupportedPhoneNumber = (
  value: string,
  supportedCountries: CountryCode[],
): boolean => {
  const phone = parsePhoneNumberFromString(value, {
    extract: false,
  });

  if (!phone || !phone.country) {
    return false;
  }

  return phone.isValid() && supportedCountries.includes(phone.country);
};
