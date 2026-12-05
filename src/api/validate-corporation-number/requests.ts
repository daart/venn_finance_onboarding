import { apiClient } from '@/api/client';

import { corporationNumberResponseSchema } from './schema';

const STATUS_OK = 200;
const STATUS_NOT_FOUND = 404;

export const validateCorporationNumber = async (corpNumber: string, signal?: AbortSignal) => {
  const { data, status } = await apiClient.get<unknown>(
    `/corporation-number/${encodeURIComponent(corpNumber)}`,
    {
      signal,
      validateStatus: (status) => status === STATUS_OK || status === STATUS_NOT_FOUND,
    },
  );

  const response = corporationNumberResponseSchema.parse(data);
  const expectedStatus = response.valid ? STATUS_OK : STATUS_NOT_FOUND;

  if (status !== expectedStatus) {
    throw new Error('Corporation number validation result does not match the HTTP status');
  }

  if (response.valid && response.corporationNumber !== corpNumber) {
    throw new Error('Corporation number validation result does not match the requested number');
  }

  return response;
};
