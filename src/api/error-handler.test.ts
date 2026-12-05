// @vitest-environment node

import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';

import { MALFORMED_ERROR_BODIES } from '@/test/fixtures/profile-details';

import { getApiErrorMessage } from './error-handler';

const fallback = 'Please try again.';

const responseError = (status: number, data: unknown) => {
  const config = { headers: new AxiosHeaders() };

  return new AxiosError('Request failed', undefined, config, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config,
  });
};

describe('getApiErrorMessage', () => {
  it('uses the non-empty HTTP 400 message returned by the API', () => {
    const error = responseError(400, { message: '  Invalid phone number  ' });

    expect(getApiErrorMessage(error, fallback)).toBe('Invalid phone number');
  });

  it.each(MALFORMED_ERROR_BODIES)(
    'uses the fallback when the HTTP 400 has $description',
    ({ body }) => {
      expect(getApiErrorMessage(responseError(400, body), fallback)).toBe(fallback);
    },
  );

  it('uses the fallback for a server error', () => {
    const error = responseError(500, { message: 'Internal server error' });

    expect(getApiErrorMessage(error, fallback)).toBe(fallback);
  });

  it('uses the fallback for a connection failure without a response', () => {
    expect(getApiErrorMessage(new AxiosError('Network Error', 'ERR_NETWORK'), fallback)).toBe(
      fallback,
    );
  });
});
