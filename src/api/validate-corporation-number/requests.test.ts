import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import {
  CORPORATION_NUMBER_VALIDATION_ROUTE,
  INVALID_CORPORATION_NUMBER,
  INVALID_CORPORATION_REPLIES,
  INVALID_CORPORATION_RESPONSE,
  VALID_PROFILE_DETAILS,
} from '../../test/fixtures/profile-details';
import { server } from '../../test/mocks/server';
import { validateCorporationNumber } from './requests';

describe('validateCorporationNumber', () => {
  it('encodes the nine-character identifier as one path segment and accepts its exact echo', async () => {
    const identifier = '012/34?56';
    const requests: Request[] = [];
    server.use(
      http.get(CORPORATION_NUMBER_VALIDATION_ROUTE, ({ request }) => {
        requests.push(request);
        return HttpResponse.json({ valid: true, corporationNumber: identifier });
      }),
    );

    await expect(validateCorporationNumber(identifier)).resolves.toEqual({
      valid: true,
      corporationNumber: identifier,
    });
    expect(requests.map(({ method, url }) => [method, new URL(url).pathname])).toEqual([
      ['GET', '/corporation-number/012%2F34%3F56'],
    ]);
  });

  it('returns the business rejection from a well-formed HTTP 404', async () => {
    server.use(
      http.get(CORPORATION_NUMBER_VALIDATION_ROUTE, () =>
        HttpResponse.json(INVALID_CORPORATION_RESPONSE, { status: 404 }),
      ),
    );

    await expect(validateCorporationNumber(INVALID_CORPORATION_NUMBER)).resolves.toEqual(
      INVALID_CORPORATION_RESPONSE,
    );
  });

  it.each(INVALID_CORPORATION_REPLIES)('rejects $description', async ({ status, body }) => {
    server.use(
      http.get(CORPORATION_NUMBER_VALIDATION_ROUTE, () => HttpResponse.json(body, { status })),
    );

    await expect(
      validateCorporationNumber(VALID_PROFILE_DETAILS.corporationNumber),
    ).rejects.toThrow();
  });

  it('rejects a malformed JSON response', async () => {
    server.use(
      http.get(
        CORPORATION_NUMBER_VALIDATION_ROUTE,
        () => new HttpResponse('{ "valid":', { headers: { 'Content-Type': 'application/json' } }),
      ),
    );

    await expect(
      validateCorporationNumber(VALID_PROFILE_DETAILS.corporationNumber),
    ).rejects.toThrow();
  });

  it('treats a 503 with a rejection-shaped body as a service failure', async () => {
    server.use(
      http.get(CORPORATION_NUMBER_VALIDATION_ROUTE, () =>
        HttpResponse.json(INVALID_CORPORATION_RESPONSE, { status: 503 }),
      ),
    );

    await expect(
      validateCorporationNumber(VALID_PROFILE_DETAILS.corporationNumber),
    ).rejects.toMatchObject({
      isAxiosError: true,
      response: { status: 503 },
    });
  });
});
