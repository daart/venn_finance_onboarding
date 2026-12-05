import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import {
  PROFILE_DETAILS_SUBMISSION_ROUTE,
  SUCCESSFUL_POST_BODIES,
  VALID_PROFILE_DETAILS,
} from '../../test/fixtures/profile-details';
import { server } from '../../test/mocks/server';
import { submitProfileDetails } from './requests';

describe('submitProfileDetails', () => {
  it.each(SUCCESSFUL_POST_BODIES)(
    'sends the four API fields and accepts HTTP 200 with $description',
    async ({ body }) => {
      const requests: Request[] = [];
      const payloads: unknown[] = [];
      server.use(
        http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, async ({ request }) => {
          requests.push(request);
          payloads.push(await request.json());
          return new HttpResponse(body, { status: 200 });
        }),
      );
      const formData = { ...VALID_PROFILE_DETAILS, showHelp: true };

      await expect(submitProfileDetails(formData)).resolves.toBeUndefined();
      expect(
        requests.map((request) => ({
          method: request.method,
          path: new URL(request.url).pathname,
          contentType: request.headers.get('content-type'),
        })),
      ).toEqual([
        {
          method: 'POST',
          path: '/profile-details',
          contentType: expect.stringMatching(/^application\/json\b/i),
        },
      ]);
      expect(payloads).toEqual([VALID_PROFILE_DETAILS]);
    },
  );

  it('preserves the status and message when the API rejects the submission', async () => {
    const data = { message: 'Invalid phone number' };
    server.use(
      http.post(PROFILE_DETAILS_SUBMISSION_ROUTE, () => HttpResponse.json(data, { status: 400 })),
    );

    await expect(submitProfileDetails(VALID_PROFILE_DETAILS)).rejects.toMatchObject({
      isAxiosError: true,
      response: { status: 400, data },
    });
  });
});
